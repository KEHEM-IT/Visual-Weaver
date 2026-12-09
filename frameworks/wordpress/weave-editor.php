<?php
/**
 * Plugin Name:       Weave Editor
 * Description:       Free open-source WYSIWYG rich text editor (Summernote/Froala style). Zero dependencies. Works anywhere.
 * Version:           1.0.0
 * Author:            Weave Editor Contributors
 * License:           MIT
 * Text Domain:       weave-editor
 */

if (!defined('ABSPATH')) exit;

define('WEAVE_EDITOR_VERSION', '1.0.0');
define('WEAVE_EDITOR_URL', plugin_dir_url(__FILE__));
define('WEAVE_EDITOR_PATH', plugin_dir_path(__FILE__));

/**
 * Shortcode: [weave_editor height="300" placeholder="Write…"] — renders editor anywhere.
 */
function weave_editor_shortcode($atts) {
    $atts = shortcode_atts([
        'height' => '300',
        'placeholder' => 'Write something…',
        'mode' => 'both',
        'name' => 'weave_content',
        'value' => '',
    ], $atts, 'weave_editor');

    wp_enqueue_style('weave-editor', WEAVE_EDITOR_URL . 'assets/weave-editor.css', [], WEAVE_EDITOR_VERSION);
    wp_enqueue_script('weave-editor', WEAVE_EDITOR_URL . 'assets/weave-editor.umd.js', [], WEAVE_EDITOR_VERSION, true);

    $id = 'weave-' . wp_generate_password(6, false);
    $html = '<textarea id="' . esc_attr($id) . '" name="' . esc_attr($atts['name']) . '">' . esc_textarea($atts['value']) . '</textarea>';
    $html .= '<div id="' . esc_attr($id) . '-mount"></div>';
    $html .= '<script>document.addEventListener("DOMContentLoaded",function(){new WeaveEditor("#' . esc_js($id) . '",{height:' . intval($atts['height']) . ',placeholder:"' . esc_js($atts['placeholder']) . '",mode:"' . esc_js($atts['mode']) . '"});});</script>';
    return $html;
}
add_shortcode('weave_editor', 'weave_editor_shortcode');

