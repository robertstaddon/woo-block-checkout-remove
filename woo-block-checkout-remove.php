<?php
/**
 * Plugin Name: Block Checkout Delete Item for WooCommerce
 * Description: Adds a cart-style trash icon under each item image in the WooCommerce Checkout block order summary so shoppers can remove products.
 * Version: 1.0.0
 * Author: Abundant Designs
 * Author URI: https://www.abundantdesigns.com
 * GitHub Plugin URI: https://github.com/robertstaddon/woo-block-checkout-remove
 * Primary Branch: main
 * Update URI: https://manage.abundantdesigns.com/wp-json/update-server/woo-block-checkout-remove/
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Requires Plugins: woocommerce
 * Text Domain: woo-block-checkout-remove
 * License: GPL-2.0-or-later
 *
 * @package WooBlockCheckoutRemove
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

define( 'WOO_BLOCK_CHECKOUT_REMOVE_VERSION', '1.0.0' );
define( 'WOO_BLOCK_CHECKOUT_REMOVE_FILE', __FILE__ );
define( 'WOO_BLOCK_CHECKOUT_REMOVE_PATH', plugin_dir_path( __FILE__ ) );
define( 'WOO_BLOCK_CHECKOUT_REMOVE_URL', plugin_dir_url( __FILE__ ) );

/**
 * Declare HPOS compatibility.
 */
add_action(
	'before_woocommerce_init',
	static function (): void {
		if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility(
				'custom_order_tables',
				__FILE__,
				true
			);
		}
	}
);

/**
 * Bootstrap the plugin after plugins are loaded.
 */
add_action(
	'plugins_loaded',
	static function (): void {
		if ( ! class_exists( 'WooCommerce' ) ) {
			add_action(
				'admin_notices',
				static function (): void {
					if ( ! current_user_can( 'activate_plugins' ) ) {
						return;
					}
					echo '<div class="notice notice-error"><p>';
					echo esc_html__(
						'Block Checkout Delete Item for WooCommerce requires WooCommerce to be active.',
						'woo-block-checkout-remove'
					);
					echo '</p></div>';
				}
			);
			return;
		}

		require_once WOO_BLOCK_CHECKOUT_REMOVE_PATH . 'includes/class-blocks-integration.php';

		add_action(
			'woocommerce_blocks_checkout_block_registration',
			static function ( $integration_registry ): void {
				if ( ! is_object( $integration_registry ) || ! method_exists( $integration_registry, 'register' ) ) {
					return;
				}
				$integration_registry->register( new Woo_Block_Checkout_Remove_Integration() );
			}
		);
	}
);
