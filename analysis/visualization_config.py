"""
Visualization Configuration for Mobile LLM Research
===================================================

Publication-quality visualization standards for consistent figures across all analyses.
Fully compliant with Elsevier journal requirements.

**Philosophy:** All figures are saved at publication quality (500 DPI + vector format).
You don't know during exploration which figures will end up in your paper, so make
everything publication-ready from the start.

Usage:
    import visualization_config as vizconfig
    vizconfig.apply_paper_style()

    # Use model-specific RAG visual properties
    props = vizconfig.get_rag_props('qwen', 'heavy_rag')
    plt.plot(x, y, **props)

    # Or use base model colors for cross-model comparisons
    for model in vizconfig.MODEL_ORDER:
        plt.plot(x, y, color=vizconfig.MODEL_COLORS[model],
                 label=vizconfig.MODEL_DISPLAY_NAMES[model])

    # Save in both formats for submission
    vizconfig.save_figure(fig, 'outputs/my_plot.png')
    # Saves: my_plot.png (500 DPI) + my_plot.eps (vector)
"""

import matplotlib.pyplot as plt
import matplotlib as mpl
from cycler import cycler

# =============================================================================
# COLOR PALETTES
# =============================================================================

# ============================================================================
# MODEL-SPECIFIC COLOR SCHEMES (unified comparative framework)
# ============================================================================

# Base model colors (consistent throughout all analyses)
MODEL_COLORS = {
    'qwen': '#2ecc71',           # Green
    'llama': '#3498db',          # Blue
    'gemma3_270m': '#f39c12',    # Orange/Gold
    'liquid': '#9b59b6',         # Purple
}

# Model metadata (keyed by same identifiers as MODEL_COLORS)
MODEL_DISPLAY_NAMES = {
    'gemma3_270m': 'Gemma-270M',
    'qwen': 'Qwen-0.5B',
    'liquid': 'LFM2-700M',
    'llama': 'Llama-1B',
}

MODEL_FULL_NAMES = {
    'gemma3_270m': 'Gemma-3-270m-it',
    'qwen': 'Qwen2.5-0.5B-Instruct',
    'liquid': 'LFM2-700M',
    'llama': 'Llama-3.2-1B-Instruct',
}

MODEL_PARAMS = {
    'gemma3_270m': 270,
    'qwen': 500,
    'liquid': 700,
    'llama': 1000,
}

# Standard model ordering (by parameter count, ascending)
MODEL_ORDER = ['gemma3_270m', 'qwen', 'liquid', 'llama']

# ============================================================================
# RAG CONFIGURATION CONSTANTS
# ============================================================================

RAG_ORDER = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']

RAG_LABELS = {
    'no_rag': 'No RAG\n(35 tok)',
    'light_rag': 'Light\n(700 tok)',
    'medium_rag': 'Medium\n(1200 tok)',
    'heavy_rag': 'Heavy\n(2400 tok)',
}

RAG_TOKENS = {
    'no_rag': 35,
    'light_rag': 700,
    'medium_rag': 1200,
    'heavy_rag': 2400,
}

# RAG configuration visual encodings per model
# Design principle: Visual intensity matches conceptual intensity
# - no_rag (minimal):    pale shade + diamond + dotted
# - light_rag (light):   light shade + triangle + dash-dot
# - medium_rag (medium): medium shade + circle + dashed
# - heavy_rag (heavy):   dark shade + square + solid

RAG_VISUAL_QWEN = {
    'no_rag': {
        'color': '#a9dfbf',       # Pale green
        'marker': 'D',            # Diamond
        'linestyle': ':',         # Dotted
        'markersize': 6,
        'linewidth': 1.5,
        'alpha': 0.8
    },
    'light_rag': {
        'color': '#58d68d',       # Light green
        'marker': '^',            # Triangle up
        'linestyle': '-.',        # Dash-dot
        'markersize': 7,
        'linewidth': 2.0,
        'alpha': 0.9
    },
    'medium_rag': {
        'color': '#2ecc71',       # Medium green (base model color)
        'marker': 'o',            # Circle
        'linestyle': '--',        # Dashed
        'markersize': 6,
        'linewidth': 2.0,
        'alpha': 1.0
    },
    'heavy_rag': {
        'color': '#1e8449',       # Dark green
        'marker': 's',            # Square
        'linestyle': '-',         # Solid
        'markersize': 7,
        'linewidth': 2.5,
        'alpha': 1.0
    }
}

RAG_VISUAL_LLAMA = {
    'no_rag': {
        'color': '#aed6f1',       # Pale blue
        'marker': 'D',
        'linestyle': ':',
        'markersize': 6,
        'linewidth': 1.5,
        'alpha': 0.8
    },
    'light_rag': {
        'color': '#5dade2',       # Light blue
        'marker': '^',
        'linestyle': '-.',
        'markersize': 7,
        'linewidth': 2.0,
        'alpha': 0.9
    },
    'medium_rag': {
        'color': '#3498db',       # Medium blue (base model color)
        'marker': 'o',
        'linestyle': '--',
        'markersize': 6,
        'linewidth': 2.0,
        'alpha': 1.0
    },
    'heavy_rag': {
        'color': '#21618c',       # Dark blue
        'marker': 's',
        'linestyle': '-',
        'markersize': 7,
        'linewidth': 2.5,
        'alpha': 1.0
    }
}

RAG_VISUAL_GEMMA = {
    'no_rag': {
        'color': '#fdebd0',       # Pale orange
        'marker': 'D',
        'linestyle': ':',
        'markersize': 6,
        'linewidth': 1.5,
        'alpha': 0.8
    },
    'light_rag': {
        'color': '#f8c471',       # Light orange
        'marker': '^',
        'linestyle': '-.',
        'markersize': 7,
        'linewidth': 2.0,
        'alpha': 0.9
    },
    'medium_rag': {
        'color': '#f39c12',       # Medium orange (base model color)
        'marker': 'o',
        'linestyle': '--',
        'markersize': 6,
        'linewidth': 2.0,
        'alpha': 1.0
    },
    'heavy_rag': {
        'color': '#935116',       # Dark orange
        'marker': 's',
        'linestyle': '-',
        'markersize': 7,
        'linewidth': 2.5,
        'alpha': 1.0
    }
}

RAG_VISUAL_LIQUID = {
    'no_rag': {
        'color': '#d7bde2',       # Pale purple
        'marker': 'D',
        'linestyle': ':',
        'markersize': 6,
        'linewidth': 1.5,
        'alpha': 0.8
    },
    'light_rag': {
        'color': '#bb8fce',       # Light purple
        'marker': '^',
        'linestyle': '-.',
        'markersize': 7,
        'linewidth': 2.0,
        'alpha': 0.9
    },
    'medium_rag': {
        'color': '#9b59b6',       # Medium purple (base model color)
        'marker': 'o',
        'linestyle': '--',
        'markersize': 6,
        'linewidth': 2.0,
        'alpha': 1.0
    },
    'heavy_rag': {
        'color': '#6c3483',       # Dark purple
        'marker': 's',
        'linestyle': '-',
        'markersize': 7,
        'linewidth': 2.5,
        'alpha': 1.0
    }
}

# RAG line styles (model-independent — consistent across all model schemes)
# Use these when you need linestyle/marker differentiation without model-specific color shading
RAG_LINE_STYLES = {
    'no_rag':     {'marker': 'D', 'linestyle': ':',  'linewidth': 1.5, 'markersize': 6},
    'light_rag':  {'marker': '^', 'linestyle': '-.', 'linewidth': 2.0, 'markersize': 7},
    'medium_rag': {'marker': 'o', 'linestyle': '--', 'linewidth': 2.0, 'markersize': 6},
    'heavy_rag':  {'marker': 's', 'linestyle': '-',  'linewidth': 2.5, 'markersize': 7},
}

# Phase Colors (DEPRECATED - phase encoding now uses fillstyle: full=prefill, none=decode)
# Colors preserved for backward compatibility but no longer actively used
PHASE_COLORS = {
    'prefill': '#6A4C93',     # Purple (now used for metrics)
    'decode': '#E63946',      # Red (reserved)
}

# System Metrics (for twin-axis plots - distinct but non-conflicting with RAG/model colors)
# Design principle: Vibrant enough to be visible, distinct from model colors (green/blue/orange/purple)
# Used for secondary y-axes showing context variables (temperature, memory, etc.)
METRIC_COLORS = {
    'temperature': '#e74c3c',      # Red (intuitive for heat; distinct from model colors)
    'memory': '#95A5A6',           # Light gray
    'cpu_freq': '#34495E',         # Dark gray
    'cpu_util': '#576574',         # Medium-dark gray
    'power': '#BDC3C7',            # Very light gray
}

METRIC_MARKERS = {
    'temperature': 'x',            # X marker (distinct from RAG: D, ^, o, s)
    'memory': '+',                 # Plus marker
    'cpu_freq': '2',               # Tri-down marker
    'cpu_util': '3',               # Tri-left marker
    'power': '1',                  # Tri-up marker
}

# General purpose palette (for other categorical data)
# Color-blind friendly IBM palette
CATEGORICAL_PALETTE = [
    '#648FFF', '#785EF0', '#DC267F', '#FE6100', '#FFB000',
    '#648FFF', '#785EF0', '#DC267F', '#FE6100', '#FFB000'
]

# Diverging palette (for comparisons, differences)
DIVERGING_PALETTE = ['#0173B2', '#56B4E9', '#DDDDDD', '#ECA400', '#CC3311']

# =============================================================================
# TYPOGRAPHY (ELSEVIER COMPLIANT)
# =============================================================================

# Elsevier approved fonts: Arial, Helvetica, Courier, Times, Times New Roman, Symbol
FONT_FAMILY = 'Arial'  # Primary choice (Helvetica is backup)

# Font sizes for finished print (7pt minimum per Elsevier guidelines)
FONT_SIZE_BASE = 9
FONT_SIZE_TITLE = 10
FONT_SIZE_LABEL = 9
FONT_SIZE_TICK = 8
FONT_SIZE_LEGEND = 8

# =============================================================================
# FIGURE SPECIFICATIONS (ELSEVIER COMPLIANT)
# =============================================================================

# DPI settings (Elsevier requirements)
# All figures saved at publication quality - you don't know what will be published yet!
DPI_PAPER = 500            # For publication (combination art: graphs with color)
DPI_LINE_ART = 1000        # For pure line art (black & white graphs)
DPI_PRESENTATION = 150     # For slides/presentations only

# Figure sizes (width, height) in inches
# Based on Elsevier column widths: 90mm (single), 140mm (1.5), 190mm (double)
FIGSIZE_SINGLE = (3.54, 2.5)       # 90mm width - single column
FIGSIZE_1_5_COL = (5.51, 3.5)      # 140mm width - 1.5 column
FIGSIZE_DOUBLE = (7.48, 4.0)       # 190mm width - double column (full width)
FIGSIZE_SQUARE = (3.54, 3.54)      # Square figure (single column)
FIGSIZE_TALL = (3.54, 5.0)         # Tall figure (single column)

# Multi-panel layouts (all double column width = 190mm max)
FIGSIZE_1x2 = (7.48, 3.5)         # 1×2 panel row
FIGSIZE_1x3 = (7.48, 3.0)         # 1×3 panel row
FIGSIZE_2x2 = (7.48, 6.0)         # 2×2 panel grid

# =============================================================================
# PLOT STYLING (ELSEVIER COMPLIANT)
# =============================================================================

# Line weights (Elsevier requirement: 0.1pt to 1.5pt)
LINE_WIDTH = 1.2
MARKER_SIZE = 5
ERROR_BAR_CAPSIZE = 3
ERROR_BAR_LINEWIDTH = 1.2

GRID_ALPHA = 0.3
GRID_LINEWIDTH = 0.5
GRID_LINESTYLE = '--'

# Annotation box styles (for ax.text / ax.annotate bbox parameter)
ANNOTATION_BBOX = dict(boxstyle='round,pad=0.3', facecolor='white', alpha=0.8, edgecolor='grey')
CALLOUT_BBOX = dict(boxstyle='round,pad=0.4', facecolor='lightyellow', alpha=0.9, edgecolor='orange')
FONT_SIZE_ANNOTATION = 8

# Boxplot defaults (unpack with **BOXPLOT_STYLE in ax.boxplot())
BOXPLOT_STYLE = {
    'showfliers': True,
    'patch_artist': True,
    'flierprops': dict(marker='.', markersize=3, alpha=0.3),
    'medianprops': dict(color='#2c3e50', linewidth=2),
    'whiskerprops': dict(linewidth=1.0),
    'capprops': dict(linewidth=1.0),
}

# Hatching pattern for secondary data (e.g., decode phase in stacked bars)
HATCH_SECONDARY = '//'

# =============================================================================
# FUNCTIONS
# =============================================================================

def apply_paper_style(use_tex=False):
    """
    Apply publication-quality styling to all matplotlib plots.
    Fully compliant with Elsevier journal requirements.
    Call this at the start of your analysis script.
    
    Parameters:
    -----------
    use_tex : bool, default=False
        Whether to use LaTeX for text rendering (requires LaTeX installation)
    """
    # Set style parameters
    plt.style.use('seaborn-v0_8-paper')
    
    # Typography (Elsevier approved fonts)
    mpl.rcParams['font.family'] = 'sans-serif'
    mpl.rcParams['font.sans-serif'] = [FONT_FAMILY, 'Helvetica', 'DejaVu Sans']
    mpl.rcParams['font.size'] = FONT_SIZE_BASE
    mpl.rcParams['axes.titlesize'] = FONT_SIZE_TITLE
    mpl.rcParams['axes.labelsize'] = FONT_SIZE_LABEL
    mpl.rcParams['xtick.labelsize'] = FONT_SIZE_TICK
    mpl.rcParams['ytick.labelsize'] = FONT_SIZE_TICK
    mpl.rcParams['legend.fontsize'] = FONT_SIZE_LEGEND
    
    # Figure settings - always publication quality
    mpl.rcParams['figure.dpi'] = DPI_PAPER  # Display at publication DPI
    mpl.rcParams['savefig.dpi'] = DPI_PAPER
    mpl.rcParams['savefig.bbox'] = 'tight'
    mpl.rcParams['savefig.pad_inches'] = 0.05
    
    # Lines and markers (within Elsevier 0.1-1.5pt range)
    mpl.rcParams['lines.linewidth'] = LINE_WIDTH
    mpl.rcParams['lines.markersize'] = MARKER_SIZE
    
    # Grid
    mpl.rcParams['axes.grid'] = True
    mpl.rcParams['grid.alpha'] = GRID_ALPHA
    mpl.rcParams['grid.linewidth'] = GRID_LINEWIDTH
    mpl.rcParams['grid.linestyle'] = GRID_LINESTYLE
    
    # Spines
    mpl.rcParams['axes.spines.top'] = False
    mpl.rcParams['axes.spines.right'] = False
    
    # LaTeX rendering (optional)
    if use_tex:
        mpl.rcParams['text.usetex'] = True
        mpl.rcParams['text.latex.preamble'] = r'\usepackage{amsmath}'
    
    # Color cycle (use categorical palette by default)
    mpl.rcParams['axes.prop_cycle'] = cycler(color=CATEGORICAL_PALETTE)


def get_rag_visual_scheme(model):
    """
    Get RAG visual encoding scheme for a specific model.

    Parameters:
    -----------
    model : str
        Model identifier: 'qwen', 'llama', 'gemma', 'gemma3_270m', 'liquid', or 'lfm2'

    Returns:
    --------
    dict
        Dictionary mapping RAG configs to visual properties (color, marker, linestyle, etc.)

    Example:
    --------
    >>> scheme = get_rag_visual_scheme('qwen')
    >>> plt.plot(x, y, **scheme['heavy_rag'])  # Unpacks all visual properties
    """
    schemes = {
        'qwen': RAG_VISUAL_QWEN,
        'llama': RAG_VISUAL_LLAMA,
        'gemma': RAG_VISUAL_GEMMA,
        'gemma3_270m': RAG_VISUAL_GEMMA,  # Alias for Gemma-3-270m-it
        'liquid': RAG_VISUAL_LIQUID,
        'lfm2': RAG_VISUAL_LIQUID,        # Alias for LFM2-700M
    }

    if model not in schemes:
        raise ValueError(f"Unknown model '{model}'. Available: {list(schemes.keys())}")

    return schemes[model].copy()


def get_rag_props(model, rag_config, phase=None):
    """
    Get complete visual properties for model, RAG config, and optional phase.

    This is the recommended way to get plotting properties - handles both single-phase
    plots (no phase encoding) and phase-comparison plots (filled vs hollow markers).

    Phase Encoding:
    ---------------
    - Default (phase=None): Full fill (no phase distinction)
    - Prefill: Full fill (burst phase, heavy instantaneous load)
    - Decode: Hollow fill (sustained phase, lighter per-token)

    Parameters:
    -----------
    model : str
        Model identifier: 'qwen', 'llama', 'gemma', 'gemma3_270m', 'liquid', or 'lfm2'
    rag_config : str
        RAG configuration: 'no_rag', 'light_rag', 'medium_rag', or 'heavy_rag'
    phase : str, optional
        Inference phase: 'prefill' or 'decode'
        If None, returns base properties with full fillstyle (no phase encoding)

    Returns:
    --------
    dict
        Visual properties ready for matplotlib unpacking with **

    Examples:
    ---------
    >>> # Single-phase plot (no phase distinction needed)
    >>> plt.plot(x, y, **get_rag_props('qwen', 'heavy_rag'))

    >>> # Phase comparison with panel separation (recommended for RQ2, RQ3-4, RQ8)
    >>> fig, (ax1, ax2) = plt.subplots(1, 2)
    >>> ax1.scatter(x, y, **get_rag_props('qwen', 'heavy_rag', 'prefill'))
    >>> ax2.scatter(x, y, **get_rag_props('qwen', 'heavy_rag', 'decode'))

    >>> # All RAG configs in one phase
    >>> for rag in ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']:
    >>>     ax.plot(x, y, **get_rag_props('qwen', rag, 'prefill'), label=rag)
    """
    # Get base properties for this model and RAG config
    scheme = get_rag_visual_scheme(model)

    if rag_config not in scheme:
        raise ValueError(f"Unknown RAG config '{rag_config}'. Available: {list(scheme.keys())}")

    props = scheme[rag_config].copy()

    # Apply phase encoding
    if phase is None:
        # Default: full markers (no phase distinction)
        props['fillstyle'] = 'full'
    elif phase == 'prefill':
        # Prefill: full markers (burst phase, heavy instantaneous load)
        props['fillstyle'] = 'full'
    elif phase == 'decode':
        # Decode: hollow markers (sustained phase, lighter per-token)
        props['fillstyle'] = 'none'
        props['markeredgewidth'] = 1.5  # Make hollow markers visible
    else:
        raise ValueError(f"Unknown phase '{phase}'. Use 'prefill', 'decode', or None")

    return props


def get_model_colors(models=None):
    """
    Get consistent colors for models.
    
    Parameters:
    -----------
    models : list, optional
        List of model names. If None, returns full dictionary.
    
    Returns:
    --------
    dict or list
    """
    if models is None:
        return MODEL_COLORS.copy()
    return [MODEL_COLORS.get(model, CATEGORICAL_PALETTE[i % len(CATEGORICAL_PALETTE)]) 
            for i, model in enumerate(models)]


def get_phase_colors():
    """Get consistent colors for inference phases."""
    return PHASE_COLORS.copy()


def get_metric_color(metric):
    """
    Get neutral color for system metrics (for twin-axis plots).

    Parameters:
    -----------
    metric : str
        Metric name: 'temperature', 'memory', 'cpu_freq', 'cpu_util', 'power'

    Returns:
    --------
    str
        Hex color code

    Example:
    --------
    >>> ax2.set_ylabel('Temperature (°C)', color=get_metric_color('temperature'))
    """
    if metric not in METRIC_COLORS:
        raise ValueError(f"Unknown metric '{metric}'. Available: {list(METRIC_COLORS.keys())}")
    return METRIC_COLORS[metric]


def get_metric_marker(metric):
    """
    Get marker style for system metrics (for twin-axis plots).

    Parameters:
    -----------
    metric : str
        Metric name: 'temperature', 'memory', 'cpu_freq', 'cpu_util', 'power'

    Returns:
    --------
    str
        Matplotlib marker code

    Example:
    --------
    >>> ax2.scatter(x, y, marker=get_metric_marker('temperature'))
    """
    if metric not in METRIC_MARKERS:
        raise ValueError(f"Unknown metric '{metric}'. Available: {list(METRIC_MARKERS.keys())}")
    return METRIC_MARKERS[metric]


def get_metric_props(metric, alpha=0.5, markersize=30):
    """
    Get complete visual properties for system metrics (for twin-axis plots).

    Parameters:
    -----------
    metric : str
        Metric name: 'temperature', 'memory', 'cpu_freq', 'cpu_util', 'power'
    alpha : float, default=0.5
        Transparency (0-1). Default 0.5 to not overpower primary data.
    markersize : int, default=30
        Size of markers

    Returns:
    --------
    dict
        Visual properties ready for matplotlib unpacking with **

    Example:
    --------
    >>> # Twin-axis plot
    >>> ax1.scatter(x, throughput, **get_rag_props('qwen', 'heavy_rag'))
    >>> ax2.scatter(x, temperature, **get_metric_props('temperature'))
    """
    return {
        'color': METRIC_COLORS[metric],
        'marker': METRIC_MARKERS[metric],
        'alpha': alpha,
        's': markersize,
        'edgecolors': 'black',
        'linewidths': 0.8
    }


def format_axis_labels(ax, xlabel=None, ylabel=None, title=None):
    """
    Apply consistent axis label formatting.
    
    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    xlabel : str, optional
    ylabel : str, optional
    title : str, optional
    """
    if xlabel:
        ax.set_xlabel(xlabel, fontsize=FONT_SIZE_LABEL, fontweight='normal')
    if ylabel:
        ax.set_ylabel(ylabel, fontsize=FONT_SIZE_LABEL, fontweight='normal')
    if title:
        ax.set_title(title, fontsize=FONT_SIZE_TITLE, fontweight='bold', pad=10)


def format_legend(ax, **kwargs):
    """
    Apply consistent legend formatting.
    
    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    **kwargs : additional arguments passed to ax.legend()
    """
    default_kwargs = {
        'fontsize': FONT_SIZE_LEGEND,
        'frameon': True,
        'fancybox': False,
        'shadow': False,
        'framealpha': 0.9,
        'edgecolor': 'gray',
        'loc': 'best'
    }
    default_kwargs.update(kwargs)
    ax.legend(**default_kwargs)


def adjust_axis_limits(ax, data, axis='y', padding=0.1):
    """
    Adjust axis limits based on data range with padding.
    Useful for fixing scale issues when data is clustered.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    data : array-like or pandas Series
        Data values to determine scale
    axis : str, default='y'
        Which axis to adjust: 'x', 'y', or 'both'
    padding : float, default=0.1
        Fraction of data range to add as padding (0.1 = 10%)

    Example:
    --------
    >>> adjust_axis_limits(ax, df['prefill_tps'], axis='y', padding=0.15)
    """
    import numpy as np

    # Convert to numpy array and remove NaN
    data = np.array(data)
    data = data[~np.isnan(data)]

    if len(data) == 0:
        return

    # Calculate data range
    data_min = np.min(data)
    data_max = np.max(data)
    data_range = data_max - data_min

    # Add padding
    padding_amount = data_range * padding
    new_min = data_min - padding_amount
    new_max = data_max + padding_amount

    # Apply limits
    if axis in ['y', 'both']:
        ax.set_ylim(new_min, new_max)
    if axis in ['x', 'both']:
        ax.set_xlim(new_min, new_max)


def save_figure(fig, filepath, dpi=None, save_vector=True, vector_format='eps', **kwargs):
    """
    Save figure with consistent settings in both raster and vector formats.
    Fully compliant with Elsevier submission requirements.

    Parameters:
    -----------
    fig : matplotlib.figure.Figure
    filepath : str or Path
        Output path for PNG (include .png extension)
        Accepts both string paths and pathlib.Path objects
    dpi : int, optional
        Override default DPI (default: 500 for combination art)
    save_vector : bool, default=True
        Whether to also save vector format (EPS/PDF) for submission
    vector_format : str, default='eps'
        Vector format to save: 'eps' or 'pdf'
    **kwargs : additional arguments passed to fig.savefig()
    """
    # Handle Path objects
    from pathlib import Path
    if isinstance(filepath, Path):
        filepath = str(filepath)

    if dpi is None:
        dpi = DPI_PAPER
    
    default_kwargs = {
        'dpi': dpi,
        'bbox_inches': 'tight',
        'pad_inches': 0.05,
        'facecolor': 'white',
        'edgecolor': 'none'
    }
    default_kwargs.update(kwargs)
    
    # Save PNG for preview/web
    png_path = filepath if filepath.endswith('.png') else filepath + '.png'
    fig.savefig(png_path, **default_kwargs)
    print(f"✓ Raster saved: {png_path} ({dpi} DPI)")
    
    # Save vector format for Elsevier submission
    if save_vector:
        base_path = png_path.replace('.png', '')
        vector_path = f"{base_path}.{vector_format}"
        
        # Remove DPI for vector formats (resolution independent)
        vector_kwargs = {k: v for k, v in default_kwargs.items() if k != 'dpi'}
        
        fig.savefig(vector_path, format=vector_format, **vector_kwargs)
        print(f"✓ Vector saved: {vector_path} (for Elsevier submission)")


def add_statistical_annotation(ax, x1, x2, y, p_value, height=None, text_offset=0.02):
    """
    Add statistical significance annotations to plots.
    
    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    x1, x2 : float
        X-coordinates of the two groups being compared
    y : float
        Y-coordinate for the annotation line (typically max_y + offset)
    p_value : float
        P-value from statistical test
    height : float, optional
        Height of the bracket. If None, calculated as 2% of y-range
    text_offset : float, default=0.02
        Vertical offset for text above bracket (as fraction of y-range)
    """
    # Determine significance stars
    if p_value < 0.001:
        stars = '***'
    elif p_value < 0.01:
        stars = '**'
    elif p_value < 0.05:
        stars = '*'
    else:
        stars = 'n.s.'
    
    # Calculate bracket height if not provided
    if height is None:
        y_range = ax.get_ylim()[1] - ax.get_ylim()[0]
        height = y_range * 0.02
    
    # Draw bracket
    bracket_y = y + height
    ax.plot([x1, x1, x2, x2], [y, bracket_y, bracket_y, y], 
            'k-', linewidth=LINE_WIDTH*0.8)
    
    # Add text
    y_range = ax.get_ylim()[1] - ax.get_ylim()[0]
    text_y = bracket_y + (y_range * text_offset)
    ax.text((x1+x2)/2, text_y, stars, 
            ha='center', va='bottom', fontsize=FONT_SIZE_LABEL)


def check_elsevier_compliance(fig, ax=None):
    """
    Check if figure meets Elsevier requirements and print warnings.
    
    Parameters:
    -----------
    fig : matplotlib.figure.Figure
    ax : matplotlib.axes.Axes, optional
        Specific axis to check. If None, checks all axes.
    """
    warnings = []
    
    # Check figure size
    width, height = fig.get_size_inches()
    if width > 7.5:
        warnings.append(f"⚠ Figure width ({width:.2f}in) exceeds double column max (7.48in)")
    
    # Check font
    if ax is None:
        axes = fig.get_axes()
    else:
        axes = [ax]
    
    approved_fonts = ['Arial', 'Helvetica', 'Courier', 'Times', 'Times New Roman', 'Symbol']
    
    for ax in axes:
        # Check font family
        font = ax.xaxis.label.get_fontname()
        if font not in approved_fonts:
            warnings.append(f"⚠ Font '{font}' not in Elsevier approved list")
        
        # Check font sizes
        label_size = ax.xaxis.label.get_fontsize()
        if label_size < 7:
            warnings.append(f"⚠ Label font size ({label_size}pt) below Elsevier minimum (7pt)")
    
    if warnings:
        print("Elsevier Compliance Warnings:")
        for warning in warnings:
            print(f"  {warning}")
    else:
        print("✓ Figure meets Elsevier requirements")
    
    return len(warnings) == 0


def get_model_display_name(model):
    """
    Get the short display name for a model.

    Parameters:
    -----------
    model : str
        Model identifier (vizconfig key or full HuggingFace name)

    Returns:
    --------
    str
        Short display name (e.g., 'Qwen-0.5B')

    Example:
    --------
    >>> get_model_display_name('qwen')
    'Qwen-0.5B'
    >>> get_model_display_name('Qwen2.5-0.5B-Instruct')
    'Qwen-0.5B'
    """
    if model in MODEL_DISPLAY_NAMES:
        return MODEL_DISPLAY_NAMES[model]
    # Try reverse lookup from full name
    for key, full in MODEL_FULL_NAMES.items():
        if full == model:
            return MODEL_DISPLAY_NAMES[key]
    return model


def resolve_model_key(model):
    """
    Resolve any model identifier (full name, display name, alias) to a vizconfig key.

    Parameters:
    -----------
    model : str
        Any model identifier

    Returns:
    --------
    str
        Vizconfig key (e.g., 'qwen', 'llama', 'gemma3_270m', 'liquid')

    Raises:
    -------
    ValueError
        If the model identifier cannot be resolved
    """
    if model in MODEL_COLORS:
        return model
    # Try full name reverse lookup
    for key, full in MODEL_FULL_NAMES.items():
        if full == model:
            return key
    # Try display name reverse lookup
    for key, display in MODEL_DISPLAY_NAMES.items():
        if display == model:
            return key
    raise ValueError(f"Unknown model '{model}'. Available: {list(MODEL_COLORS.keys())} "
                     f"or full names: {list(MODEL_FULL_NAMES.values())}")


def add_annotation(ax, text, xy, xytext=None, style='info', fontsize=None, **kwargs):
    """
    Add a consistently-styled annotation to a plot.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    text : str
        Annotation text
    xy : tuple
        (x, y) point to annotate (in data coordinates), or use
        transform=ax.transAxes in kwargs for axes-relative positioning
    xytext : tuple, optional
        (x, y) position for the text. If None, text is placed at xy.
    style : str, default='info'
        'info' — white background (ANNOTATION_BBOX)
        'callout' — yellow background with arrow (CALLOUT_BBOX)
    fontsize : int, optional
        Override default FONT_SIZE_ANNOTATION
    **kwargs : additional arguments passed to ax.annotate()
    """
    if fontsize is None:
        fontsize = FONT_SIZE_ANNOTATION

    bbox = ANNOTATION_BBOX if style == 'info' else CALLOUT_BBOX

    ann_kwargs = {'fontsize': fontsize, 'bbox': bbox}

    if xytext is not None:
        ann_kwargs['xytext'] = xytext
        if style == 'callout':
            ann_kwargs['arrowprops'] = dict(arrowstyle='->', color='grey', lw=1.2)

    ann_kwargs.update(kwargs)
    ax.annotate(text, xy=xy, **ann_kwargs)


def format_rag_xaxis(ax):
    """
    Apply standard RAG x-axis tick labels to a plot with 4 RAG positions.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
        Axis with x-ticks at positions 0, 1, 2, 3

    Example:
    --------
    >>> ax.bar(range(4), values)
    >>> format_rag_xaxis(ax)
    """
    ax.set_xticks(range(len(RAG_ORDER)))
    ax.set_xticklabels([RAG_LABELS[r] for r in RAG_ORDER], fontsize=FONT_SIZE_TICK)


# =============================================================================
# EXAMPLE USAGE
# =============================================================================

if __name__ == "__main__":
    """
    Example demonstrating model-specific RAG visualization.
    Run this file directly to see the style in action.
    """
    import numpy as np

    # Apply style
    apply_paper_style()

    # Example 1: Single model analysis (Qwen) - Model colors with RAG intensity
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=FIGSIZE_DOUBLE)

    # Get Qwen's RAG visual scheme
    qwen_scheme = get_rag_visual_scheme('qwen')

    rag_configs = ['no_rag', 'light_rag', 'medium_rag', 'heavy_rag']
    latencies = [100, 250, 400, 800]
    colors = [qwen_scheme[rag]['color'] for rag in rag_configs]

    ax1.bar(range(len(rag_configs)), latencies, color=colors, edgecolor='black', linewidth=0.5)
    ax1.set_xticks(range(len(rag_configs)))
    ax1.set_xticklabels(['No RAG', 'Light', 'Medium', 'Heavy'])
    format_axis_labels(ax1, xlabel='RAG Configuration', ylabel='Latency (ms)',
                      title='Qwen: Prefill Latency (Green = Qwen)')

    # Example 2: Cross-model comparison
    x = np.linspace(0, 10, 50)

    # Plot each model's heavy_rag performance
    for model in ['qwen', 'llama', 'gemma']:
        scheme = get_rag_visual_scheme(model)
        heavy = scheme['heavy_rag']
        y = np.sin(x) * (1 + 0.2 * list(MODEL_COLORS.keys()).index(model))
        ax2.plot(x, y, label=f'{model.capitalize()} (heavy RAG)',
                color=heavy['color'], marker=heavy['marker'],
                linestyle=heavy['linestyle'], linewidth=heavy['linewidth'],
                markersize=heavy['markersize'], markevery=5)

    format_axis_labels(ax2, xlabel='Context Length (tokens)', ylabel='Throughput (tokens/sec)',
                      title='Cross-Model: Heavy RAG Comparison')
    format_legend(ax2)

    plt.tight_layout()

    # Check compliance
    check_elsevier_compliance(fig)

    # Save in both formats
    save_figure(fig, 'example_visualization.png')
    plt.show()

    print("\n✓ Visualization config working correctly!")
    print(f"✓ Using Elsevier-approved font: {FONT_FAMILY}")
    print(f"✓ DPI for submission: {DPI_PAPER}")
    print(f"✓ Figure sizes comply with Elsevier column widths")
    print(f"\n✓ Model colors: {MODEL_COLORS}")
    print(f"✓ Visual intensity matches conceptual intensity:")
    print(f"  - Pale + dotted (no_rag) → Dark + solid (heavy_rag)")

