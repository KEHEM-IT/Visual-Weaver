<?php
/**
 * Plugin Name:       Visual Weaver
 * Description:       Free open-source WYSIWYG rich text editor. Zero dependencies. Works anywhere.
 * Version:           1.2.0
 * Author:            Visual Weaver Contributors
 * License:           MIT
 * Text Domain:       visual-weaver
 */

if (!defined('ABSPATH')) exit;

define('VISUAL_WEAVER_VERSION', '1.2.0');
define('VISUAL_WEAVER_URL', plugin_dir_url(__FILE__));
define('VISUAL_WEAVER_PATH', plugin_dir_path(__FILE__));

/**
 * Shortcode: [visual_weaver height="300" placeholder="Write…"] — renders editor anywhere.
 */
function visual_weaver_shortcode($atts) {
    $atts = shortcode_atts([
        'height' => '300',
        'placeholder' => 'Write something…',
        'mode' => 'both',
        'name' => 'weave_content',
        'value' => '',
        'disabled_tools' => '',
    ], $atts, 'visual_weaver');

    wp_enqueue_style('visual-weaver', VISUAL_WEAVER_URL . 'assets/visual-weaver.css', [], VISUAL_WEAVER_VERSION);
    wp_enqueue_script('visual-weaver', VISUAL_WEAVER_URL . 'assets/visual-weaver.umd.js', [], VISUAL_WEAVER_VERSION, true);

    $id = 'visual-weaver-' . wp_generate_password(6, false);
    $html = '<textarea id="' . esc_attr($id) . '" name="' . esc_attr($atts['name']) . '">' . esc_textarea($atts['value']) . '</textarea>';
    $html .= '<div id="' . esc_attr($id) . '-mount"></div>';
    $disabled_tools = array_values(array_filter(array_map('sanitize_key', explode(',', $atts['disabled_tools']))));
    $options = wp_json_encode([
        'height' => intval($atts['height']),
        'placeholder' => $atts['placeholder'],
        'mode' => $atts['mode'],
        'disabledTools' => $disabled_tools,
    ], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    $html .= '<script>document.addEventListener("DOMContentLoaded",function(){new VisualWeaver("#' . esc_js($id) . '",' . $options . ');});</script>';
    return $html;
}
add_shortcode('visual_weaver', 'visual_weaver_shortcode');

