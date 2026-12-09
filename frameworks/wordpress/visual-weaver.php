<?php
/**
 * Plugin Name:       Visual Weaver
 * Description:       Free open-source WYSIWYG rich text editor (Summernote/Froala style). Zero dependencies. Works anywhere.
 * Version:           1.0.0
 * Author:            Visual Weaver Contributors
 * License:           MIT
 * Text Domain:       visual-weaver
 */

if (!defined('ABSPATH')) exit;

define('VISUAL_WEAVER_VERSION', '1.0.0');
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
    ], $atts, 'visual_weaver');

    wp_enqueue_style('visual-weaver', VISUAL_WEAVER_URL . 'assets/visual-weaver.css', [], VISUAL_WEAVER_VERSION);
    wp_enqueue_script('visual-weaver', VISUAL_WEAVER_URL . 'assets/visual-weaver.umd.js', [], VISUAL_WEAVER_VERSION, true);

    $id = 'visual-weaver-' . wp_generate_password(6, false);
    $html = '<textarea id="' . esc_attr($id) . '" name="' . esc_attr($atts['name']) . '">' . esc_textarea($atts['value']) . '</textarea>';
    $html .= '<div id="' . esc_attr($id) . '-mount"></div>';
    $html .= '<script>document.addEventListener("DOMContentLoaded",function(){new VisualWeaver("#' . esc_js($id) . '",{height:' . intval($atts['height']) . ',placeholder:"' . esc_js($atts['placeholder']) . '",mode:"' . esc_js($atts['mode']) . '"});});</script>';
    return $html;
}
add_shortcode('visual_weaver', 'visual_weaver_shortcode');

