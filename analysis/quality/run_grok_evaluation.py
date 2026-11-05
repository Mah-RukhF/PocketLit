#!/usr/bin/env python3
"""
Score the on-device quality responses with Grok as a third LLM judge.

Same rubric, system prompt and evaluation prompt as the GPT judge
(run_openai_evaluation.py) and the Opus judge (run_claude_evaluation.py).
Only the judge model differs. Calls the Cursor CLI (`agent -p`) headless
on the user's Cursor subscription. Resumable: re-run to continue.

    python run_grok_evaluation.py --limit 1
    python run_grok_evaluation.py --sample 25
    python run_grok_evaluation.py --wait-on-limit
"""

import argparse
import atexit
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path

import pandas as pd

from run_openai_evaluation import SYSTEM_PROMPT, build_evaluation_prompt
from run_claude_evaluation import (
    load_inferences, extract_evaluation, CRITERIA, CLI_DOMAIN_INSTRUCTION,
    seconds_until_reset,
)

JUDGE_MODEL = 'grok-4.7-high'
JUDGE_EFFORT = 'high'
JUDGE_PROMPT_MODE = 'system_prepended'
CLI_TIMEOUT_S = 900
CLI_ATTEMPTS = 3
FCA_DOMAINS = {
    'www.fca.org.uk',
    'www.handbook.fca.org.uk',
    'register.fca.org.uk',
}

SCRIPT_DIR = Path(__file__).parent
OUT_DIR = SCRIPT_DIR / 'results' / 'grok_judge'
RESULTS_CSV = OUT_DIR / 'grok_cli_results.csv'
SEARCH_LOG = OUT_DIR / 'grok_cli_searches.jsonl'
CLI_CONFIG = Path.home() / '.cursor' / 'cli-config.json'

CLI_COLUMNS = (
    ['experimentId', 'model', 'ragConfig', 'queryId', 'repetition', 'source_batch']
    + [f'grok_{c}{s}' for c in CRITERIA for s in ('', '_justification')]
    + ['grok_overall', 'grok_summary', 'grok_error', 'grok_attempts', 'grok_seconds',
       'grok_web_searches', 'grok_input_tokens', 'grok_output_tokens', 'grok_num_turns',
       'grok_stop_reason', 'judge_model', 'judge_effort', 'judge_backend',
       'judge_output_mode', 'cli_version', 'judge_prompt_mode', 'scored_at']
)

_web_search_restore = None


def find_agent_cli():
    if os.environ.get('AGENT_BIN'):
        return os.environ['AGENT_BIN']
    on_path = shutil.which('agent')
    if on_path:
        return on_path
    raise FileNotFoundError('Cursor agent CLI not found; set AGENT_BIN to its path')


def cli_version(agent_bin):
    proc = subprocess.run([agent_bin, '--version'], capture_output=True, text=True, timeout=30)
    return (proc.stdout or proc.stderr).strip().splitlines()[-1].strip()


def enable_web_search_approval():
    """Turn on auto-accept web search for this process, and put it back on exit.

    The CLI has no per-call flag for this. Without it, headless runs reject
    every search. --force is not used, because that would also allow file edits.
    The allowlist cannot pre-approve searches: it matches the whole query text.
    """
    global _web_search_restore
    if not CLI_CONFIG.exists():
        raise FileNotFoundError(f'Cursor CLI config not found: {CLI_CONFIG}')
    data = json.loads(CLI_CONFIG.read_text())
    previous = bool(data.get('autoAcceptWebSearch'))
    if previous:
        return
    data['autoAcceptWebSearch'] = True
    CLI_CONFIG.write_text(json.dumps(data, indent=2) + '\n')
    _web_search_restore = False

    def restore():
        global _web_search_restore
        if _web_search_restore is None:
            return
        try:
            current = json.loads(CLI_CONFIG.read_text())
            current['autoAcceptWebSearch'] = _web_search_restore
            CLI_CONFIG.write_text(json.dumps(current, indent=2) + '\n')
        finally:
            _web_search_restore = None

    atexit.register(restore)

    def _stop(signum, _frame):
        restore()
        raise SystemExit(128 + signum)

    signal.signal(signal.SIGTERM, _stop)
    signal.signal(signal.SIGHUP, _stop)


def build_prompt(inf):
    user = build_evaluation_prompt(
        inf.get('query', ''), inf.get('response', ''), inf.get('retrievedDocuments', []))
    # No --system-prompt flag on this CLI. Ask mode is read-only, but there is
    # no tool allowlist, so the file/fetch line is an instruction rather than
    # an enforced restriction.
    return (
        SYSTEM_PROMPT
        + CLI_DOMAIN_INSTRUCTION
        + "\n\nDo not read or edit files, and do not fetch URLs. "
        + "If you need an external source, use web search only."
        + "\n\n"
        + user
        + "\n\nReply with only the JSON object, no other text."
    )


def hosts_in_query(query):
    hosts = []
    if not query:
        return hosts
    for match in re.finditer(r'site:([^\s]+)', query, re.I):
        host = match.group(1).lower().split('/')[0]
        host = re.sub(r'^https?://', '', host)
        hosts.append(host)
    for match in re.finditer(r'https?://([^/\s]+)', query, re.I):
        hosts.append(match.group(1).lower())
    return hosts


def parse_stream(stdout):
    """Return (result_event, searches, assistant_texts)."""
    searches, assistant_texts, result = [], [], None
    for line in stdout.splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        kind = event.get('type')
        if kind == 'assistant':
            parts = []
            for block in event.get('message', {}).get('content') or []:
                if isinstance(block, dict) and block.get('type') == 'text':
                    parts.append(block.get('text') or '')
            if parts:
                assistant_texts.append(''.join(parts))
        elif kind == 'tool_call' and event.get('subtype') == 'completed':
            for name, inner in (event.get('tool_call') or {}).items():
                if 'Search' not in name and 'Fetch' not in name:
                    continue
                args = (inner or {}).get('args') or {}
                res = (inner or {}).get('result') or {}
                rejected = isinstance(res, dict) and 'rejected' in res
                entry = {
                    'tool': name,
                    'rejected': rejected,
                    'reason': (res.get('rejected') or {}).get('reason') if rejected else '',
                }
                if 'Search' in name:
                    entry['query'] = args.get('searchTerm', '')
                    entry['hosts'] = hosts_in_query(entry['query'])
                else:
                    entry['url'] = args.get('url', '')
                    entry['hosts'] = hosts_in_query(entry['url'])
                searches.append(entry)
        elif kind == 'result':
            result = event
    return result, searches, assistant_texts


def evaluation_text(assistant_texts, result_text):
    for text in reversed(assistant_texts):
        if 'factual_accuracy' in text:
            return text
    if result_text and 'factual_accuracy' in result_text:
        return result_text
    if assistant_texts:
        return assistant_texts[-1]
    return result_text or ''


def is_usage_limit(row):
    return bool(re.search(
        r"hit your .*limit|usage limit|rate limit|quota|\b429\b|too many requests|"
        r"resource_exhausted|try again later|rate_limit",
        row.get('grok_error', ''), re.I))


def is_format_error(row):
    return bool(re.search(r'invalid JSON|invalid evaluation|no result',
                          row.get('grok_error', '')))


def wait_seconds(message):
    match = re.search(r'(\d+)\s*(second|minute|hour)', message or '', re.I)
    if match:
        amount = int(match.group(1))
        unit = match.group(2).lower()
        factor = 1 if unit.startswith('s') else 60 if unit.startswith('m') else 3600
        return amount * factor + 30
    return seconds_until_reset(message or '', fallback_s=1800)


def run_cli_judge(agent_bin, inf, workdir):
    prompt = build_prompt(inf)
    cmd = [
        agent_bin, '-p',
        '--model', JUDGE_MODEL,
        '--output-format', 'stream-json',
        '--mode', 'ask',
        '--workspace', workdir,
        '--trust',
    ]
    start = time.time()
    proc = subprocess.run(
        cmd, input=prompt, capture_output=True, text=True,
        cwd=workdir, timeout=CLI_TIMEOUT_S,
    )
    seconds = round(time.time() - start, 1)
    result, searches, assistant_texts = parse_stream(proc.stdout)
    web_searches = [s for s in searches if 'Search' in s.get('tool', '') and not s.get('rejected')]
    row = {
        'grok_seconds': seconds,
        'grok_web_searches': len(web_searches),
        'grok_num_turns': len(assistant_texts),
    }
    if result is None:
        detail = (proc.stderr or proc.stdout or '').strip()
        row['grok_error'] = f'no result (exit {proc.returncode}): {detail[-300:]}'
        return row, searches
    usage = result.get('usage') or {}
    row['grok_input_tokens'] = (
        usage.get('inputTokens', 0) + usage.get('cacheReadTokens', 0)
        + usage.get('cacheWriteTokens', 0)
    )
    row['grok_output_tokens'] = usage.get('outputTokens', 0)
    row['grok_stop_reason'] = result.get('subtype')
    if result.get('is_error') or result.get('subtype') != 'success':
        row['grok_error'] = f"{result.get('subtype')}: {str(result.get('result'))[:300]}"
        return row, searches
    text = evaluation_text(assistant_texts, result.get('result') or '')
    evaluation, error = extract_evaluation(text)
    if error:
        row['grok_error'] = error
        return row, searches
    scores = []
    for criterion in CRITERIA:
        row[f'grok_{criterion}'] = evaluation[criterion]['score']
        row[f'grok_{criterion}_justification'] = evaluation[criterion]['justification']
        scores.append(evaluation[criterion]['score'])
    row['grok_overall'] = round(sum(scores) / len(scores), 2)
    row['grok_summary'] = evaluation.get('overall_assessment', '')
    return row, searches


def non_fca_hosts(searches):
    hosts = []
    for search in searches:
        if search.get('rejected'):
            continue
        found = search.get('hosts') or []
        if 'Search' in search.get('tool', '') and not found:
            hosts.append('(no site restriction)')
        for host in found:
            if host not in FCA_DOMAINS:
                hosts.append(host)
    return hosts


def main():
    parser = argparse.ArgumentParser(description='Score quality responses with Grok as judge')
    parser.add_argument('--limit', type=int, help='Score at most this many responses this run')
    parser.add_argument('--sample', type=int,
                        help='Score a seeded sample spread across model x RAG config')
    parser.add_argument('--include', help="Only response files matching this glob, e.g. 'bm25_thirteen/*'")
    parser.add_argument('--wait-on-limit', action='store_true',
                        help='On a usage limit, sleep until the stated reset time and continue')
    args = parser.parse_args()

    agent_bin = find_agent_cli()
    version = cli_version(agent_bin)
    enable_web_search_approval()

    inferences = load_inferences(args.include)
    done = set()
    if RESULTS_CSV.exists():
        prev = pd.read_csv(RESULTS_CSV)
        if list(prev.columns) != CLI_COLUMNS:
            prev = prev.reindex(columns=CLI_COLUMNS)
            prev.to_csv(RESULTS_CSV, index=False)
        done = set(prev.loc[prev['grok_overall'].notna(), 'experimentId'])
    todo = [key for key in inferences if key not in done]
    if args.sample:
        frame = pd.DataFrame([
            {'id': key, 'cell': (inferences[key]['model'], inferences[key]['ragConfig'])}
            for key in todo
        ]).sample(frac=1, random_state=42)
        frame['rank'] = frame.groupby('cell').cumcount()
        todo = frame.sort_values(['rank', 'cell'], kind='stable')['id'].tolist()[:args.sample]
    if args.limit:
        todo = todo[:args.limit]

    print(f"Cursor CLI: {agent_bin}", flush=True)
    print(f"CLI version: {version}", flush=True)
    print(f"Model: {JUDGE_MODEL}  prompt mode: {JUDGE_PROMPT_MODE}", flush=True)
    print(f"{len(done)} already scored, {len(todo)} to score now", flush=True)
    if not todo:
        return 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for n, exp_id in enumerate(todo, 1):
        inf = inferences[exp_id]
        workdir = tempfile.mkdtemp(prefix='grok_judge_')
        try:
            while True:
                row, searches, attempt = {}, [], 1
                for attempt in range(1, CLI_ATTEMPTS + 1):
                    try:
                        row, searches = run_cli_judge(agent_bin, inf, workdir)
                    except subprocess.TimeoutExpired:
                        row, searches = {'grok_error': f'timeout after {CLI_TIMEOUT_S}s'}, []
                    if is_usage_limit(row) or not is_format_error(row):
                        break
                if not is_usage_limit(row):
                    break
                if not args.wait_on_limit:
                    print(f"Usage limit reached at {n}/{len(todo)}: {row.get('grok_error', '')[-160:]}")
                    print("Stopping. Re-run later (or use --wait-on-limit) to continue.")
                    return 1
                pause = wait_seconds(row.get('grok_error', ''))
                resume_at = datetime.fromtimestamp(time.time() + pause).strftime('%H:%M')
                print(f"Usage limit reached at {n}/{len(todo)}; waiting until {resume_at}", flush=True)
                time.sleep(pause)
        finally:
            shutil.rmtree(workdir, ignore_errors=True)

        row['grok_attempts'] = attempt
        row = {
            'experimentId': exp_id,
            'model': inf.get('model'),
            'ragConfig': inf.get('ragConfig'),
            'queryId': inf.get('queryId'),
            'repetition': inf.get('repetition'),
            'source_batch': inf['_source_batch'],
            **row,
            'judge_model': JUDGE_MODEL,
            'judge_effort': JUDGE_EFFORT,
            'judge_backend': 'cursor_cli',
            'judge_output_mode': 'text',
            'cli_version': version,
            'judge_prompt_mode': JUDGE_PROMPT_MODE,
            'scored_at': datetime.now().isoformat(),
        }
        pd.DataFrame([row]).reindex(columns=CLI_COLUMNS).to_csv(
            RESULTS_CSV, mode='a', index=False, header=not RESULTS_CSV.exists())
        with open(SEARCH_LOG, 'a') as log:
            log.write(json.dumps({'experimentId': exp_id, 'searches': searches}) + '\n')

        outside = non_fca_hosts(searches)
        flag = f" NON-FCA {outside}" if outside else ''
        print(
            f"[{n}/{len(todo)}] {str(inf.get('model')):<28} {str(inf.get('ragConfig')):<16} "
            f"{str(inf.get('queryId')):<8} overall={row.get('grok_overall')} "
            f"searches={row.get('grok_web_searches')} {row.get('grok_seconds')}s "
            f"{row.get('grok_error', '')}{flag}",
            flush=True,
        )
    return 0


if __name__ == '__main__':
    sys.exit(main() or 0)
