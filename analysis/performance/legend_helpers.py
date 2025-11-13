"""
Helper functions for intelligent legend placement to avoid data occlusion.
"""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle


def find_best_legend_location(ax, x_data, y_data, legend_size_inches=(1.5, 1.0),
                               padding=0.05, candidate_locations=None,
                               density_threshold=20.0):
    """
    Find the best legend location that minimizes overlap with data points.

    Strategy:
    1. Divide plot into grid regions
    2. Calculate data density in each region
    3. Place legend in region with lowest density
    4. If all locations exceed density_threshold, return None (caller should place outside)
    5. Fall back to matplotlib's 'best' if issues occur

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
        The axis containing the plot
    x_data : array-like or list of array-like
        X-coordinates of data points (can be list for multiple series)
    y_data : array-like or list of array-like
        Y-coordinates of data points (can be list for multiple series)
    legend_size_inches : tuple, default=(1.5, 1.0)
        Approximate legend size in inches (width, height)
    padding : float, default=0.05
        Padding around edges as fraction of axis range
    candidate_locations : list, optional
        List of matplotlib location strings to consider
        Default: ['upper right', 'upper left', 'lower left', 'lower right',
                  'center left', 'center right', 'upper center', 'lower center']
    density_threshold : float, default=20.0
        Maximum acceptable density score. If all locations exceed this,
        returns None to indicate legend should be placed outside.

    Returns:
    --------
    str or None : Best matplotlib legend location string, or None if all locations
                  exceed density_threshold (indicating external placement needed)

    Example:
    --------
    >>> ax.scatter(x, y)
    >>> best_loc = find_best_legend_location(ax, x, y)
    >>> if best_loc:
    >>>     ax.legend(loc=best_loc)
    >>> else:
    >>>     ax.legend(loc='center left', bbox_to_anchor=(1, 0.5))
    """

    # Default candidate locations (corners and centers)
    if candidate_locations is None:
        candidate_locations = [
            'upper right', 'upper left', 'lower left', 'lower right',
            'center left', 'center right', 'upper center', 'lower center'
        ]

    # Handle multiple data series
    if isinstance(x_data, list):
        x_all = np.concatenate([np.array(x).flatten() for x in x_data])
        y_all = np.concatenate([np.array(y).flatten() for y in y_data])
    else:
        x_all = np.array(x_data).flatten()
        y_all = np.array(y_data).flatten()

    # Remove NaN values
    valid_mask = ~(np.isnan(x_all) | np.isnan(y_all))
    x_all = x_all[valid_mask]
    y_all = y_all[valid_mask]

    if len(x_all) == 0:
        return 'best'  # Fallback for empty data

    # Get axis limits
    xlim = ax.get_xlim()
    ylim = ax.get_ylim()
    x_range = xlim[1] - xlim[0]
    y_range = ylim[1] - ylim[0]

    # Get figure DPI for size calculations
    fig = ax.get_figure()
    dpi = fig.dpi
    bbox = ax.get_position()
    ax_width_inches = bbox.width * fig.get_figwidth()
    ax_height_inches = bbox.height * fig.get_figheight()

    # Convert legend size from inches to data coordinates
    legend_width_data = (legend_size_inches[0] / ax_width_inches) * x_range
    legend_height_data = (legend_size_inches[1] / ax_height_inches) * y_range

    # Add padding
    x_pad = padding * x_range
    y_pad = padding * y_range

    # Define legend box coordinates for each location
    legend_boxes = {
        'upper right': (xlim[1] - legend_width_data - x_pad, ylim[1] - legend_height_data - y_pad,
                       xlim[1] - x_pad, ylim[1] - y_pad),
        'upper left': (xlim[0] + x_pad, ylim[1] - legend_height_data - y_pad,
                      xlim[0] + legend_width_data + x_pad, ylim[1] - y_pad),
        'lower left': (xlim[0] + x_pad, ylim[0] + y_pad,
                      xlim[0] + legend_width_data + x_pad, ylim[0] + legend_height_data + y_pad),
        'lower right': (xlim[1] - legend_width_data - x_pad, ylim[0] + y_pad,
                       xlim[1] - x_pad, ylim[0] + legend_height_data + y_pad),
        'center left': (xlim[0] + x_pad, (ylim[0] + ylim[1])/2 - legend_height_data/2,
                       xlim[0] + legend_width_data + x_pad, (ylim[0] + ylim[1])/2 + legend_height_data/2),
        'center right': (xlim[1] - legend_width_data - x_pad, (ylim[0] + ylim[1])/2 - legend_height_data/2,
                        xlim[1] - x_pad, (ylim[0] + ylim[1])/2 + legend_height_data/2),
        'upper center': ((xlim[0] + xlim[1])/2 - legend_width_data/2, ylim[1] - legend_height_data - y_pad,
                        (xlim[0] + xlim[1])/2 + legend_width_data/2, ylim[1] - y_pad),
        'lower center': ((xlim[0] + xlim[1])/2 - legend_width_data/2, ylim[0] + y_pad,
                        (xlim[0] + xlim[1])/2 + legend_width_data/2, ylim[0] + legend_height_data + y_pad),
    }

    # Calculate data point density in each legend box
    densities = {}
    for loc in candidate_locations:
        if loc not in legend_boxes:
            continue

        x_min, y_min, x_max, y_max = legend_boxes[loc]

        # Count points inside this box
        inside = np.sum(
            (x_all >= x_min) & (x_all <= x_max) &
            (y_all >= y_min) & (y_all <= y_max)
        )

        # Also consider nearby points (weighted by distance)
        # Points just outside the box still cause visual clutter
        margin = 0.1  # 10% margin around box
        x_margin = margin * legend_width_data
        y_margin = margin * legend_height_data

        nearby = np.sum(
            (x_all >= x_min - x_margin) & (x_all <= x_max + x_margin) &
            (y_all >= y_min - y_margin) & (y_all <= y_max + y_margin)
        ) - inside  # Don't double-count inside points

        # Weighted score: inside points count more than nearby
        densities[loc] = inside * 2.0 + nearby * 0.5

    # Find location with minimum density
    if densities:
        best_loc = min(densities, key=densities.get)
        min_density = densities[best_loc]

        # Check if even the best location is too crowded
        if min_density > density_threshold:
            return None  # Signal to caller: place legend outside

        return best_loc
    else:
        return 'best'  # Fallback


def format_legend_smart(ax, x_data, y_data, fontsize=8, framealpha=0.9,
                        legend_size_inches=(1.2, 0.8), markerscale=0.7,
                        density_threshold=20.0, **legend_kwargs):
    """
    Wrapper that combines smart location finding with legend formatting.
    Automatically places legend outside if all internal locations would occlude data.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    x_data, y_data : array-like or list of array-like
        Data coordinates for density calculation
    fontsize : int, default=8
        Legend font size (7-8pt is standard for academic papers)
    framealpha : float
        Legend background transparency
    legend_size_inches : tuple, default=(1.2, 0.8)
        Approximate legend size (reduced from 1.5x1.0 for smaller text)
    markerscale : float, default=0.7
        Scale factor for legend markers relative to plot markers
    density_threshold : float, default=20.0
        Maximum acceptable data density. If all internal locations exceed this,
        legend is placed outside the plot area automatically.
    **legend_kwargs : additional arguments passed to ax.legend()

    Returns:
    --------
    matplotlib.legend.Legend : The created legend object

    Example:
    --------
    >>> ax.scatter(x1, y1, label='Series 1')
    >>> ax.scatter(x2, y2, label='Series 2')
    >>> format_legend_smart(ax, [x1, x2], [y1, y2], fontsize=8)
    # Legend will be placed inside if possible, outside if data is too dense
    """

    # Find best location with updated size
    best_loc = find_best_legend_location(ax, x_data, y_data,
                                         legend_size_inches=legend_size_inches,
                                         density_threshold=density_threshold)

    # If best_loc is None, all internal locations are too crowded - place outside
    if best_loc is None:
        legend = ax.legend(loc='center left', bbox_to_anchor=(1, 0.5),
                          fontsize=fontsize, framealpha=framealpha,
                          edgecolor='black', fancybox=False, markerscale=markerscale,
                          **legend_kwargs)
    else:
        # Apply legend with smart location and smaller sizing
        legend = ax.legend(loc=best_loc, fontsize=fontsize, framealpha=framealpha,
                          edgecolor='black', fancybox=False, markerscale=markerscale,
                          **legend_kwargs)

    return legend


def visualize_legend_placement(ax, x_data, y_data, legend_size_inches=(1.5, 1.0)):
    """
    Debug function to visualize candidate legend locations and their densities.
    Draws rectangles showing where the legend would be placed at each location.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
    x_data, y_data : array-like
    legend_size_inches : tuple

    Example:
    --------
    >>> fig, ax = plt.subplots()
    >>> ax.scatter(x, y)
    >>> visualize_legend_placement(ax, x, y)
    >>> plt.show()
    """

    locations = ['upper right', 'upper left', 'lower left', 'lower right',
                'center left', 'center right', 'upper center', 'lower center']

    colors = plt.cm.RdYlGn_r(np.linspace(0.2, 0.8, len(locations)))

    # Get boxes and densities
    xlim = ax.get_xlim()
    ylim = ax.get_ylim()
    x_range = xlim[1] - xlim[0]
    y_range = ylim[1] - ylim[0]

    fig = ax.get_figure()
    bbox = ax.get_position()
    ax_width_inches = bbox.width * fig.get_figwidth()
    ax_height_inches = bbox.height * fig.get_figheight()

    legend_width_data = (legend_size_inches[0] / ax_width_inches) * x_range
    legend_height_data = (legend_size_inches[1] / ax_height_inches) * y_range

    padding = 0.05
    x_pad = padding * x_range
    y_pad = padding * y_range

    legend_boxes = {
        'upper right': (xlim[1] - legend_width_data - x_pad, ylim[1] - legend_height_data - y_pad,
                       legend_width_data, legend_height_data),
        'upper left': (xlim[0] + x_pad, ylim[1] - legend_height_data - y_pad,
                      legend_width_data, legend_height_data),
        'lower left': (xlim[0] + x_pad, ylim[0] + y_pad,
                      legend_width_data, legend_height_data),
        'lower right': (xlim[1] - legend_width_data - x_pad, ylim[0] + y_pad,
                       legend_width_data, legend_height_data),
    }

    # Handle data
    if isinstance(x_data, list):
        x_all = np.concatenate([np.array(x).flatten() for x in x_data])
        y_all = np.concatenate([np.array(y).flatten() for y in y_data])
    else:
        x_all = np.array(x_data).flatten()
        y_all = np.array(y_data).flatten()

    valid_mask = ~(np.isnan(x_all) | np.isnan(y_all))
    x_all = x_all[valid_mask]
    y_all = y_all[valid_mask]

    # Draw boxes and count points
    for i, (loc, (x, y, w, h)) in enumerate(legend_boxes.items()):
        inside = np.sum(
            (x_all >= x) & (x_all <= x + w) &
            (y_all >= y) & (y_all <= y + h)
        )

        rect = Rectangle((x, y), w, h, linewidth=2, edgecolor=colors[i],
                        facecolor=colors[i], alpha=0.3)
        ax.add_patch(rect)

        # Add text showing density
        ax.text(x + w/2, y + h/2, f'{loc}\n{inside} pts',
               ha='center', va='center', fontsize=8, fontweight='bold')

    ax.set_title('Legend Placement Density Analysis')


# Example usage:
"""
# Simple usage with visualization_config:
from legend_helpers import format_legend_smart

# After plotting:
ax.scatter(x1, y1, label='Series 1', ...)
ax.scatter(x2, y2, label='Series 2', ...)

# Smart legend placement:
format_legend_smart(ax, [x1, x2], [y1, y2], fontsize=9)

# Or manually find location and use with visualization_config:
best_loc = find_best_legend_location(ax, [x1, x2], [y1, y2])
vizconfig.format_legend(ax, fontsize=9, loc=best_loc)  # If vizconfig.format_legend accepts loc

# Debug visualization:
visualize_legend_placement(ax, x_data, y_data)
"""
