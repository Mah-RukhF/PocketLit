"""
Helper functions for dynamic mediation analysis and visualization.
"""
import numpy as np
from scipy.stats import pearsonr


def determine_mediation_type(r_x_z, p_x_z, r_z_y, p_z_y, beta_x_direct, p_x_direct,
                              beta_z, p_z, r_x_y_unadjusted, alpha=0.05):
    """
    Determine mediation type based on Baron & Kenny (1986) criteria.

    Parameters:
    -----------
    r_x_z : float
        Correlation between X (predictor) and Z (mediator)
    p_x_z : float
        P-value for X→Z relationship
    r_z_y : float
        Correlation between Z (mediator) and Y (outcome)
    p_z_y : float
        P-value for Z→Y relationship
    beta_x_direct : float
        Direct effect coefficient (X→Y controlling for Z)
    p_x_direct : float
        P-value for direct effect
    beta_z : float
        Mediator effect coefficient (Z→Y controlling for X)
    p_z : float
        P-value for mediator effect
    r_x_y_unadjusted : float
        Unadjusted correlation between X and Y
    alpha : float, default=0.05
        Significance threshold

    Returns:
    --------
    dict with keys:
        'type': str - 'full', 'partial', 'none', or 'inconsistent'
        'conclusion': str - Full description of mediation type
        'show_direct_path': bool - Whether to show direct X→Y path
        'direct_path_style': str - 'dashed' (partial) or 'none' (full)
        'color_scheme': dict - Colors for different path types
    """

    # Check Baron & Kenny criteria
    criterion_1 = (abs(r_x_z) > 0 and p_x_z < alpha)  # X→Z significant
    criterion_2 = (abs(r_z_y) > 0 and p_z_y < alpha)  # Z→Y significant
    criterion_3 = (abs(r_x_y_unadjusted) > 0)          # X→Y exists (unadjusted)
    criterion_4_full = (p_x_direct >= alpha)           # Direct effect becomes non-significant
    criterion_4_partial = (p_x_direct < alpha and abs(beta_x_direct) < abs(r_x_y_unadjusted))

    result = {
        'type': 'none',
        'conclusion': 'No Mediation',
        'show_direct_path': True,
        'direct_path_style': 'solid',
        'direct_path_color': 'black',
        'mediator_path_color': 'gray',
        'conclusion_color': 'lightgray',
        'paths': []
    }

    # Decision tree
    if not (criterion_1 and criterion_2 and criterion_3):
        # Prerequisites not met
        result['type'] = 'none'
        result['conclusion'] = 'No Mediation\n(prerequisites not met)'
        result['mediator_path_color'] = 'lightgray'
        result['direct_path_style'] = 'solid'
        result['direct_path_color'] = 'black'
        result['conclusion_color'] = 'lightgray'

    elif criterion_4_full:
        # Full mediation: direct effect becomes non-significant
        result['type'] = 'full'
        result['conclusion'] = 'Full Mediation'
        result['show_direct_path'] = False  # Or show as very faint
        result['mediator_path_color'] = 'darkgreen'
        result['conclusion_color'] = 'lightgreen'

    elif criterion_4_partial:
        # Partial mediation: direct effect remains significant but reduced
        result['type'] = 'partial'
        result['conclusion'] = 'Partial Mediation'
        result['show_direct_path'] = True
        result['direct_path_style'] = 'dashed'
        result['direct_path_color'] = 'gray'
        result['mediator_path_color'] = 'black'
        result['conclusion_color'] = 'yellow'

    else:
        # Inconsistent results
        result['type'] = 'inconsistent'
        result['conclusion'] = 'Inconsistent\n(check assumptions)'
        result['show_direct_path'] = True
        result['direct_path_style'] = 'dotted'
        result['direct_path_color'] = 'red'
        result['mediator_path_color'] = 'black'
        result['conclusion_color'] = 'lightcoral'

    # Summarize which paths exist
    result['paths'] = {
        'x_to_z': {'exists': criterion_1, 'r': r_x_z, 'p': p_x_z},
        'z_to_y': {'exists': criterion_2, 'beta': beta_z, 'p': p_z},
        'x_to_y_direct': {'exists': p_x_direct < alpha, 'beta': beta_x_direct, 'p': p_x_direct},
        'x_to_y_total': {'r': r_x_y_unadjusted}
    }

    return result


def draw_mediation_diagram(ax, mediation_result, r_x_z, beta_z, beta_x_direct,
                           model_color='steelblue', label_x='X', label_z='Z', label_y='Y'):
    """
    Draw a mediation path diagram based on statistical results.

    Parameters:
    -----------
    ax : matplotlib.axes.Axes
        Axis to draw on
    mediation_result : dict
        Result from determine_mediation_type()
    r_x_z : float
        Correlation for X→Z path
    beta_z : float
        Coefficient for Z→Y path (from ANCOVA)
    beta_x_direct : float
        Direct effect coefficient X→Y (from ANCOVA)
    model_color : str
        Base color for nodes
    label_x, label_z, label_y : str
        Node labels
    """

    ax.axis('off')
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)

    # Nodes
    ax.text(0.5, 0.75, label_x, ha='center', fontsize=10,
            bbox=dict(boxstyle='round', facecolor=model_color, alpha=0.3, edgecolor='black'))
    ax.text(0.5, 0.50, label_z, ha='center', fontsize=10,
            bbox=dict(boxstyle='round', facecolor=model_color, alpha=0.5, edgecolor='black'))
    ax.text(0.5, 0.25, label_y, ha='center', fontsize=10,
            bbox=dict(boxstyle='round', facecolor=model_color, alpha=0.3, edgecolor='black'))

    # Get path styling from mediation result
    mediator_color = mediation_result['mediator_path_color']
    direct_color = mediation_result['direct_path_color']
    direct_style = mediation_result['direct_path_style']

    # Arrow: X → Z
    path_xz = mediation_result['paths']['x_to_z']
    arrow_width = 2 if path_xz['exists'] else 1
    ax.annotate('', xy=(0.5, 0.53), xytext=(0.5, 0.71),
                arrowprops=dict(arrowstyle='->', lw=arrow_width, color=mediator_color))

    # Significance stars
    stars_xz = '***' if path_xz['p'] < 0.001 else ('**' if path_xz['p'] < 0.01 else ('*' if path_xz['p'] < 0.05 else 'n.s.'))
    ax.text(0.65, 0.62, f"r={r_x_z:.3f}{stars_xz}", fontsize=9, style='italic')

    # Arrow: Z → Y (controlled effect)
    path_zy = mediation_result['paths']['z_to_y']
    arrow_width = 2 if path_zy['exists'] else 1
    ax.annotate('', xy=(0.5, 0.29), xytext=(0.5, 0.47),
                arrowprops=dict(arrowstyle='->', lw=arrow_width, color=mediator_color))

    stars_zy = '***' if path_zy['p'] < 0.001 else ('**' if path_zy['p'] < 0.01 else ('*' if path_zy['p'] < 0.05 else 'n.s.'))
    ax.text(0.65, 0.38, f"β={beta_z:.2f}{stars_zy}", fontsize=9, style='italic')

    # Direct effect: X → Y (controlling for Z)
    if mediation_result['show_direct_path']:
        path_xy = mediation_result['paths']['x_to_y_direct']
        arrow_width = 1.5 if path_xy['exists'] else 1

        ax.annotate('', xy=(0.35, 0.27), xytext=(0.35, 0.73),
                    arrowprops=dict(arrowstyle='->', lw=arrow_width,
                                   color=direct_color, linestyle=direct_style))

        stars_xy = '***' if path_xy['p'] < 0.001 else ('**' if path_xy['p'] < 0.01 else ('*' if path_xy['p'] < 0.05 else 'n.s.'))
        ax.text(0.15, 0.50, f"β={beta_x_direct:.2f}{stars_xy}\n(direct)",
                fontsize=8, style='italic', ha='center', color=direct_color)

    # Conclusion box
    ax.text(0.5, 0.10, mediation_result['conclusion'], ha='center', fontsize=9,
            fontweight='bold', style='italic',
            bbox=dict(boxstyle='round', facecolor=mediation_result['conclusion_color'],
                     alpha=0.3))


# Example usage:
"""
# After running ANCOVA:
mediation_result = determine_mediation_type(
    r_x_z=r_seq_temp,
    p_x_z=p_seq_temp,
    r_z_y=r_temp_tps,
    p_z_y=p_temp_tps,
    beta_x_direct=model.params['sequence_position'],
    p_x_direct=model.pvalues['sequence_position'],
    beta_z=model.params['pre_inference_temp'],
    p_z=model.pvalues['pre_inference_temp'],
    r_x_y_unadjusted=r_seq_tps
)

# Draw diagram:
draw_mediation_diagram(
    ax=axes[0, 1],
    mediation_result=mediation_result,
    r_x_z=r_seq_temp,
    beta_z=model.params['pre_inference_temp'],
    beta_x_direct=model.params['sequence_position'],
    model_color=vizconfig.MODEL_COLORS['qwen'],
    label_x='Sequence',
    label_z='Temperature',
    label_y='Throughput'
)
"""
