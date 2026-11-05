#!/usr/bin/env python3
"""
Quality Evaluation Script using Claude (Opus) as a second LLM judge
====================================================================

Re-scores the on-device responses with Claude Opus 5.5 using exactly the same
rubric, system prompt and evaluation prompt as the GPT judge
(run_openai_evaluation.py), including FCA-restricted web search, so the two
judges differ only in the judging model.

Runs through the Message Batches API (50% cost). Results are keyed by
experimentId so they join 1:1 with the GPT-judge CSVs.

Usage:
    # 1. Synchronous pilot on a few responses (prints cost per response)
    python run_claude_evaluation.py pilot --n 5

    # 2. Submit everything as a batch (batch id saved to the state file)
    python run_claude_evaluation.py submit

    # 3. Check progress
    python run_claude_evaluation.py status

    # 4. Download results, resume any paused turns, write CSV
    python run_claude_evaluation.py collect

    # Alternative without an API account: score through the Claude Code CLI
    # (headless, uses the Claude subscription). Resumable - re-run to continue.
    python run_claude_evaluation.py cli --limit 1
    python run_claude_evaluation.py cli

Credentials:
    API modes: an `ant auth login` profile, or ANTHROPIC_API_KEY in analysis/quality/.env
    cli mode: the Claude Code login (desktop app or `claude` CLI)
"""

import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timedelta
from pathlib import Path

import anthropic
import pandas as pd
from dotenv import load_dotenv

# Same rubric + prompt as the GPT judge
from run_openai_evaluation import SYSTEM_PROMPT, EVALUATION_CRITERIA, build_evaluation_prompt

load_dotenv()
load_dotenv(Path(__file__).parent / '.env')

SCRIPT_DIR = Path(__file__).parent
PROJECT_ROOT = SCRIPT_DIR.parent.parent
DATA_DIR = PROJECT_ROOT / 'experiment_data' / 'quality'
OUT_DIR = SCRIPT_DIR / 'results' / 'opus_judge'
STATE_FILE = OUT_DIR / 'batch_state.json'

JUDGE_MODEL = 'claude-opus-5-5'
JUDGE_EFFORT = 'medium'          # Opus 5.5 default; recorded in outputs
MAX_TOKENS = 16000
MAX_PAUSE_RESUMES = 3

# Opus 5.5 pricing, USD per million tokens (Batch API = 50% of these)
PRICE_INPUT = 4.00
PRICE_OUTPUT = 20.00

CRITERIA = ['factual_accuracy', 'completeness', 'consumer_clarity',
            'hallucination_check', 'consumer_safety']

# Mirrors the GPT judge's web_search tool (same domains and location)
WEB_SEARCH_TOOL = {
    'type': 'web_search_20260209',
    'name': 'web_search',
    'max_uses': 5,
    'allowed_domains': [
        'www.fca.org.uk',
        'www.handbook.fca.org.uk',
        'register.fca.org.uk',
    ],
    'user_location': {
        'type': 'approximate',
        'country': 'GB',
        'city': 'London',
        'region': 'London',
    },
}

# JSON schema equivalent to run_openai_evaluation.EvaluationResult
_CRITERION_SCHEMA = {
    'type': 'object',
    'properties': {
        'score': {'type': 'integer', 'enum': [1, 2, 3, 4, 5]},
        'justification': {'type': 'string'},
    },
    'required': ['score', 'justification'],
    'additionalProperties': False,
}
OUTPUT_SCHEMA = {
    'type': 'object',
    'properties': {
        **{c: _CRITERION_SCHEMA for c in CRITERIA},
        'overall_assessment': {'type': 'string'},
    },
    'required': CRITERIA + ['overall_assessment'],
    'additionalProperties': False,
}


def load_inferences(include_glob=None):
    """Load every on-device response, keyed by experimentId."""
    files = sorted(glob.glob(str(DATA_DIR / 'quality_responses_*.json')))
    files += sorted(glob.glob(str(DATA_DIR / '*' / 'quality_responses_*.json')))
    if include_glob:
        files = [f for f in files if Path(f).match(include_glob)]

    inferences = {}
    for f in files:
        batch_name = Path(f).parent.name if Path(f).parent != DATA_DIR else 'initial'
        with open(f) as fh:
            data = json.load(fh)
        for inf in data['inferences']:
            exp_id = inf['experimentId']
            if exp_id in inferences:
                raise ValueError(f'Duplicate experimentId {exp_id} in {f}')
            inf['_source_batch'] = batch_name
            inferences[exp_id] = inf
    return inferences


def build_params(inf):
    """Request parameters for one response (identical prompt to the GPT judge)."""
    prompt = build_evaluation_prompt(
        inf.get('query', ''),
        inf.get('response', ''),
        inf.get('retrievedDocuments', []),
    )
    return {
        'model': JUDGE_MODEL,
        'max_tokens': MAX_TOKENS,
        'system': SYSTEM_PROMPT,
        'messages': [{'role': 'user', 'content': prompt}],
        'tools': [WEB_SEARCH_TOOL],
        'output_config': {
            'effort': JUDGE_EFFORT,
            'format': {'type': 'json_schema', 'schema': OUTPUT_SCHEMA},
        },
    }


def custom_id_for(exp_id):
    # Batch custom_id must be 1-64 chars of [a-zA-Z0-9_-]
    return re.sub(r'[^a-zA-Z0-9_-]', '_', exp_id)[:64]


def resume_paused(client, params, message):
    """Continue a pause_turn response until it finishes (synchronous)."""
    messages = list(params['messages'])
    resumes = 0
    while message.stop_reason == 'pause_turn' and resumes < MAX_PAUSE_RESUMES:
        messages.append({'role': 'assistant', 'content': message.content})
        message = client.messages.create(**{**params, 'messages': messages})
        resumes += 1
    return message, resumes


def parse_message(message):
    """Extract the scores and usage from a finished judge message."""
    usage = message.usage
    server_tool_use = getattr(usage, 'server_tool_use', None)
    row = {
        'opus_stop_reason': message.stop_reason,
        'opus_input_tokens': usage.input_tokens,
        'opus_output_tokens': usage.output_tokens,
        'opus_web_searches': getattr(server_tool_use, 'web_search_requests', 0) if server_tool_use else 0,
    }
    if message.stop_reason == 'refusal':
        row['opus_error'] = 'refusal'
        return row

    text_blocks = [b.text for b in message.content if b.type == 'text']
    if not text_blocks:
        row['opus_error'] = 'no text block'
        return row
    try:
        evaluation = json.loads(text_blocks[-1])
    except json.JSONDecodeError as e:
        row['opus_error'] = f'invalid JSON: {e}'
        return row

    scores = []
    for c in CRITERIA:
        score = evaluation[c]['score']
        row[f'opus_{c}'] = score
        row[f'opus_{c}_justification'] = evaluation[c]['justification']
        scores.append(score)
    row['opus_overall'] = round(sum(scores) / len(scores), 2)
    row['opus_summary'] = evaluation.get('overall_assessment', '')
    return row


def cost_usd(row, batch=True):
    cost = (row.get('opus_input_tokens', 0) * PRICE_INPUT
            + row.get('opus_output_tokens', 0) * PRICE_OUTPUT) / 1e6
    return cost * (0.5 if batch else 1.0)


def load_state():
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text())
    return {}


def save_state(state):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2))


def cmd_pilot(client, args):
    inferences = load_inferences(args.include)
    # Spread the pilot across RAG configs and models
    df = pd.DataFrame([{'id': k, 'model': v.get('model'), 'rag': v.get('ragConfig')}
                       for k, v in inferences.items()])
    sample = df.groupby('rag', group_keys=False).apply(
        lambda g: g.sample(min(len(g), max(1, args.n // df['rag'].nunique())), random_state=42))
    sample = sample.head(args.n)

    rows = []
    for exp_id in sample['id']:
        inf = inferences[exp_id]
        params = build_params(inf)
        start = time.time()
        message = client.messages.create(**params)
        message, resumes = resume_paused(client, params, message)
        row = {'experimentId': exp_id, **parse_message(message),
               'opus_pause_resumes': resumes, 'seconds': round(time.time() - start, 1)}
        rows.append(row)
        print(f"{inf['model']:<24} {inf['ragConfig']:<15} {inf['queryId']:<8} "
              f"overall={row.get('opus_overall')} searches={row['opus_web_searches']} "
              f"in={row['opus_input_tokens']} out={row['opus_output_tokens']} "
              f"stop={row['opus_stop_reason']} err={row.get('opus_error', '')} "
              f"({row['seconds']}s)")

    pilot = pd.DataFrame(rows)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pilot.to_csv(OUT_DIR / 'pilot_results.csv', index=False)

    per_response = sum(cost_usd(r, batch=True) for r in rows) / len(rows)
    print(f"\nMean batch token cost per response: ${per_response:.4f}")
    print(f"Projected token cost for {len(inferences)} responses: ${per_response * len(inferences):.2f}")
    print(f"Mean web searches per response: {pilot['opus_web_searches'].mean():.2f} "
          f"(web search fees are billed separately per search)")


def cmd_submit(client, args):
    state = load_state()
    if state.get('batch_id') and not args.force:
        print(f"Batch already submitted: {state['batch_id']} (use --force to submit another)")
        return 1

    inferences = load_inferences(args.include)
    already = set()
    results_csv = OUT_DIR / 'opus_judge_results.csv'
    if results_csv.exists():
        prev = pd.read_csv(results_csv)
        already = set(prev.loc[prev['opus_overall'].notna(), 'experimentId'])
    todo = {k: v for k, v in inferences.items() if k not in already}

    id_map = {custom_id_for(k): k for k in todo}
    if len(id_map) != len(todo):
        raise ValueError('custom_id collision after sanitising experimentIds')

    requests = [{'custom_id': cid, 'params': build_params(todo[exp_id])}
                for cid, exp_id in id_map.items()]
    batch = client.messages.batches.create(requests=requests)

    state.update({
        'batch_id': batch.id,
        'submitted_at': datetime.now().isoformat(),
        'judge_model': JUDGE_MODEL,
        'effort': JUDGE_EFFORT,
        'web_search_tool': WEB_SEARCH_TOOL,
        'n_requests': len(requests),
        'custom_id_map': id_map,
    })
    save_state(state)
    print(f"Submitted batch {batch.id} with {len(requests)} requests "
          f"({len(already)} already scored, skipped)")


def cmd_status(client, args):
    state = load_state()
    batch = client.messages.batches.retrieve(state['batch_id'])
    c = batch.request_counts
    print(f"{batch.id}: {batch.processing_status} | processing={c.processing} "
          f"succeeded={c.succeeded} errored={c.errored} canceled={c.canceled} expired={c.expired}")


def cmd_collect(client, args):
    state = load_state()
    batch = client.messages.batches.retrieve(state['batch_id'])
    if batch.processing_status != 'ended':
        print(f"Batch not finished yet: {batch.processing_status}")
        return 1

    inferences = load_inferences(args.include)
    id_map = state['custom_id_map']
    raw_path = OUT_DIR / f"raw_results_{state['batch_id']}.jsonl"

    rows = []
    with open(raw_path, 'w') as raw:
        for result in client.messages.batches.results(state['batch_id']):
            exp_id = id_map[result.custom_id]
            inf = inferences[exp_id]
            row = {'experimentId': exp_id, 'model': inf.get('model'),
                   'ragConfig': inf.get('ragConfig'), 'queryId': inf.get('queryId'),
                   'repetition': inf.get('repetition'), 'source_batch': inf['_source_batch']}
            if result.result.type == 'succeeded':
                message = result.result.message
                resumes = 0
                if message.stop_reason == 'pause_turn':
                    message, resumes = resume_paused(client, build_params(inf), message)
                raw.write(json.dumps({'experimentId': exp_id, 'message': message.to_dict()}) + '\n')
                row.update(parse_message(message))
                row['opus_pause_resumes'] = resumes
            else:
                row['opus_error'] = f'batch result {result.result.type}'
            rows.append(row)

    df = pd.DataFrame(rows)
    df['judge_model'] = JUDGE_MODEL
    df['judge_effort'] = JUDGE_EFFORT
    results_csv = OUT_DIR / 'opus_judge_results.csv'
    if results_csv.exists():
        prev = pd.read_csv(results_csv)
        prev = prev[~prev['experimentId'].isin(df['experimentId'])]
        df = pd.concat([prev, df], ignore_index=True)
    df.to_csv(results_csv, index=False)

    ok = df['opus_overall'].notna().sum()
    total_cost = sum(cost_usd(r) for r in rows)
    print(f"Wrote {results_csv} ({ok}/{len(df)} scored)")
    print(f"Token cost this batch: ${total_cost:.2f}; web searches: {int(df['opus_web_searches'].fillna(0).sum())}")
    failed = df[df['opus_overall'].isna()]
    if len(failed):
        print(f"{len(failed)} responses not scored; reasons: {failed['opus_error'].value_counts().to_dict()}")
        print("Re-run 'submit --force' to retry only those.")


# ---------------------------------------------------------------------------
# Claude Code CLI mode (no API account needed)
# ---------------------------------------------------------------------------

CLI_RESULTS_CSV = OUT_DIR / 'opus_cli_results.csv'
CLI_SEARCH_LOG = OUT_DIR / 'opus_cli_searches.jsonl'
CLI_TIMEOUT_S = 900
CLI_ATTEMPTS = 3

# 'text': the judge answers with the JSON the evaluation prompt already asks
# for, validated here. 'json_schema': the CLI's --json-schema check, which
# failed ~11-30% of calls even after retries, so it is kept only for reference
CLI_OUTPUT_MODES = ('text', 'json_schema')

# Fixed column order so rows appended across runs (including failures) line up
CLI_COLUMNS = (
    ['experimentId', 'model', 'ragConfig', 'queryId', 'repetition', 'source_batch']
    + [f'opus_{c}{s}' for c in CRITERIA for s in ('', '_justification')]
    + ['opus_overall', 'opus_summary', 'opus_error', 'opus_attempts', 'opus_seconds',
       'opus_web_searches', 'opus_input_tokens', 'opus_output_tokens', 'opus_num_turns',
       'opus_stop_reason', 'judge_model', 'judge_effort', 'judge_backend',
       'judge_output_mode', 'scored_at']
)

# The API mode restricts domains server-side; the CLI's WebSearch tool can only
# be steered, so this line is appended to the GPT judge's system prompt and
# every search is logged for verification
CLI_DOMAIN_INSTRUCTION = (
    "\n\nWhen you use web search, restrict every search to these domains "
    "(pass them as allowed_domains): www.fca.org.uk, www.handbook.fca.org.uk, "
    "register.fca.org.uk. Do not search any other site."
)


def find_claude_cli():
    """Locate the Claude Code binary: CLAUDE_BIN, PATH, then the desktop app bundle."""
    if os.environ.get('CLAUDE_BIN'):
        return os.environ['CLAUDE_BIN']
    on_path = shutil.which('claude')
    if on_path:
        return on_path
    bundled = sorted(glob.glob(os.path.expanduser(
        '~/Library/Application Support/Claude/claude-code/*/*/claude.app/Contents/MacOS/claude')),
        key=os.path.getmtime)
    if bundled:
        return bundled[-1]
    raise FileNotFoundError('Claude Code CLI not found; set CLAUDE_BIN to its path')


def extract_evaluation(text):
    """Parse and validate the judge's JSON answer; returns (evaluation, error)."""
    text = (text or '').strip()
    start, end = text.find('{'), text.rfind('}')
    if start == -1 or end <= start:
        return None, f'invalid JSON: no object in {text[:200]!r}'
    try:
        evaluation = json.loads(text[start:end + 1])
    except json.JSONDecodeError as e:
        return None, f'invalid JSON: {e}'
    for c in CRITERIA:
        item = evaluation.get(c)
        if not isinstance(item, dict) or item.get('score') not in (1, 2, 3, 4, 5) \
                or not isinstance(item.get('justification'), str):
            return None, f'invalid evaluation: bad or missing {c}'
    return evaluation, None


def run_cli_judge(claude_bin, inf, workdir, output_mode='text'):
    """Score one response with `claude -p`; returns (row, searches)."""
    prompt = build_evaluation_prompt(
        inf.get('query', ''), inf.get('response', ''), inf.get('retrievedDocuments', []))
    schema_args = ['--json-schema', json.dumps(OUTPUT_SCHEMA)] if output_mode == 'json_schema' else []
    cmd = [
        claude_bin, '-p',
        '--model', JUDGE_MODEL,
        '--effort', JUDGE_EFFORT,
        '--system-prompt', SYSTEM_PROMPT + CLI_DOMAIN_INSTRUCTION,
        '--tools', 'WebSearch',
        '--allowedTools', 'WebSearch',
        *schema_args,
        '--output-format', 'stream-json', '--verbose',
        '--no-session-persistence',
        '--strict-mcp-config', '--mcp-config', '{"mcpServers": {}}',
        '--disable-slash-commands',
        '--setting-sources', '',
    ]
    # Drop markers of any enclosing Claude Code session so the judge starts clean
    env = {k: v for k, v in os.environ.items()
           if not k.startswith(('CLAUDECODE', 'CLAUDE_CODE_'))}
    start = time.time()
    proc = subprocess.run(cmd, input=prompt, capture_output=True, text=True,
                          cwd=workdir, timeout=CLI_TIMEOUT_S, env=env)
    seconds = round(time.time() - start, 1)

    searches, result = [], None
    for line in proc.stdout.splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get('type') == 'assistant':
            for block in event.get('message', {}).get('content', []):
                if block.get('type') == 'tool_use' and block.get('name') == 'WebSearch':
                    searches.append(block.get('input', {}))
        elif event.get('type') == 'result':
            result = event

    row = {'opus_seconds': seconds, 'opus_web_searches': len(searches)}
    if result is None:
        row['opus_error'] = f'no result (exit {proc.returncode}): {proc.stderr.strip()[-300:]}'
        return row, searches

    usage = result.get('usage', {})
    row.update({
        'opus_input_tokens': usage.get('input_tokens', 0)
            + usage.get('cache_read_input_tokens', 0) + usage.get('cache_creation_input_tokens', 0),
        'opus_output_tokens': usage.get('output_tokens', 0),
        'opus_num_turns': result.get('num_turns'),
        'opus_stop_reason': result.get('subtype'),
    })
    if result.get('subtype') != 'success':
        row['opus_error'] = f"{result.get('subtype')}: {str(result.get('result'))[:300]}"
        return row, searches
    evaluation = result.get('structured_output')
    if evaluation is None:
        evaluation, error = extract_evaluation(result.get('result'))
        if error:
            row['opus_error'] = error
            return row, searches

    scores = []
    for c in CRITERIA:
        row[f'opus_{c}'] = evaluation[c]['score']
        row[f'opus_{c}_justification'] = evaluation[c]['justification']
        scores.append(evaluation[c]['score'])
    row['opus_overall'] = round(sum(scores) / len(scores), 2)
    row['opus_summary'] = evaluation.get('overall_assessment', '')
    return row, searches


def is_usage_limit(row):
    return bool(re.search(r"hit your .*limit|usage limit|rate limit|quota|\b429\b",
                          row.get('opus_error', ''), re.I))


def seconds_until_reset(message, margin_s=180, fallback_s=1800):
    """Seconds until the reset time in e.g. "... resets 8:10pm (Europe/London)"."""
    m = re.search(r'resets\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)', message, re.I)
    if not m:
        return fallback_s
    hour = int(m.group(1)) % 12 + (12 if m.group(3).lower() == 'pm' else 0)
    now = datetime.now()
    reset = now.replace(hour=hour, minute=int(m.group(2) or 0), second=0, microsecond=0)
    if reset <= now:
        reset += timedelta(days=1)
    wait_s = (reset - now).total_seconds() + margin_s
    # Session limits reset within hours; a longer wait means the parse went wrong
    return wait_s if wait_s <= 6 * 3600 else fallback_s


def cmd_cli(args):
    claude_bin = find_claude_cli()
    inferences = load_inferences(args.include)
    done = set()
    if CLI_RESULTS_CSV.exists():
        prev = pd.read_csv(CLI_RESULTS_CSV)
        if list(prev.columns) != CLI_COLUMNS:
            # Older file layout: rewrite it in the current column order before appending.
            # Rows from before output modes existed all used the json_schema check
            if 'judge_output_mode' not in prev.columns:
                prev['judge_output_mode'] = 'json_schema'
            prev = prev.reindex(columns=CLI_COLUMNS)
            prev.to_csv(CLI_RESULTS_CSV, index=False)
        done = set(prev.loc[prev['opus_overall'].notna(), 'experimentId'])
    todo = [k for k in inferences if k not in done]
    if args.sample:
        # Round-robin over model x RAG config cells (seeded) so a small run
        # covers every combination before repeating any
        df = pd.DataFrame([{'id': k, 'cell': (inferences[k]['model'], inferences[k]['ragConfig'])}
                           for k in todo]).sample(frac=1, random_state=42)
        df['rank'] = df.groupby('cell').cumcount()
        todo = df.sort_values(['rank', 'cell'], kind='stable')['id'].tolist()[:args.sample]
    if args.limit:
        todo = todo[:args.limit]
    print(f"Claude CLI: {claude_bin}")
    print(f"{len(done)} already scored, {len(todo)} to score now")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    workdir = tempfile.mkdtemp(prefix='opus_judge_')  # empty dir: no CLAUDE.md picked up
    for n, exp_id in enumerate(todo, 1):
        inf = inferences[exp_id]
        while True:
            for attempt in range(1, CLI_ATTEMPTS + 1):
                try:
                    row, searches = run_cli_judge(claude_bin, inf, workdir, args.output_mode)
                except subprocess.TimeoutExpired:
                    row, searches = {'opus_error': f'timeout after {CLI_TIMEOUT_S}s'}, []
                if is_usage_limit(row):
                    break
                # Format failures are intermittent; a fresh attempt usually passes
                if not re.search(r'structured_output|invalid JSON|invalid evaluation',
                                 row.get('opus_error', '')):
                    break
            if not is_usage_limit(row):
                break
            if not args.wait_on_limit:
                print(f"Usage limit reached at {n}/{len(todo)}: {row['opus_error'][-120:]}")
                print("Stopping. Re-run later (or use --wait-on-limit) to continue.")
                return 1
            wait_s = seconds_until_reset(row['opus_error'])
            resume_at = datetime.fromtimestamp(time.time() + wait_s).strftime('%H:%M')
            print(f"Usage limit reached at {n}/{len(todo)}; waiting until {resume_at}", flush=True)
            time.sleep(wait_s)
        row['opus_attempts'] = attempt
        row = {'experimentId': exp_id, 'model': inf.get('model'), 'ragConfig': inf.get('ragConfig'),
               'queryId': inf.get('queryId'), 'repetition': inf.get('repetition'),
               'source_batch': inf['_source_batch'], **row,
               'judge_model': JUDGE_MODEL, 'judge_effort': JUDGE_EFFORT,
               'judge_backend': 'claude_code_cli', 'judge_output_mode': args.output_mode,
               'scored_at': datetime.now().isoformat()}

        # Append as we go so an interrupted run (e.g. usage limit) can resume
        pd.DataFrame([row]).reindex(columns=CLI_COLUMNS).to_csv(
            CLI_RESULTS_CSV, mode='a', index=False, header=not CLI_RESULTS_CSV.exists())
        with open(CLI_SEARCH_LOG, 'a') as log:
            log.write(json.dumps({'experimentId': exp_id, 'searches': searches}) + '\n')

        print(f"[{n}/{len(todo)}] {inf['model']:<24} {inf['ragConfig']:<15} {inf['queryId']:<8} "
              f"overall={row.get('opus_overall')} searches={row.get('opus_web_searches')} "
              f"{row.get('opus_seconds')}s {row.get('opus_error', '')}", flush=True)


def main():
    parser = argparse.ArgumentParser(description='Score quality responses with Claude Opus as judge')
    sub = parser.add_subparsers(dest='command', required=True)
    for name in ['pilot', 'submit', 'status', 'collect', 'cli']:
        p = sub.add_parser(name)
        p.add_argument('--include', help="Only response files matching this glob, e.g. 'bm25_thirteen/*'")
        if name == 'pilot':
            p.add_argument('--n', type=int, default=5, help='Number of responses to pilot')
        if name == 'submit':
            p.add_argument('--force', action='store_true', help='Submit even if a batch id exists')
        if name == 'cli':
            p.add_argument('--limit', type=int, help='Score at most this many responses this run')
            p.add_argument('--sample', type=int,
                           help='Score a seeded sample spread across model x RAG config')
            p.add_argument('--wait-on-limit', action='store_true',
                           help='On a usage limit, sleep until the stated reset time and continue')
            p.add_argument('--output-mode', choices=CLI_OUTPUT_MODES, default='text',
                           help="How the judge returns scores (default: text = validated plain JSON)")
    args = parser.parse_args()

    if args.command == 'cli':
        return cmd_cli(args)

    # Credentials resolve like the ant CLI: ANTHROPIC_API_KEY, else the
    # active `ant auth login` profile
    client = anthropic.Anthropic()
    commands = {'pilot': cmd_pilot, 'submit': cmd_submit, 'status': cmd_status, 'collect': cmd_collect}
    try:
        return commands[args.command](client, args)
    except anthropic.AuthenticationError:
        print("Error: no valid Anthropic credentials.")
        print("Run 'ant auth login', or set ANTHROPIC_API_KEY in analysis/quality/.env")
        return 1


if __name__ == '__main__':
    sys.exit(main() or 0)
