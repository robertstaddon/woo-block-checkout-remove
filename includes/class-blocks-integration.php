<?php
/**
 * Checkout block integration.
 *
 * @package WooBlockCheckoutRemove
 */

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

use Automattic\WooCommerce\Blocks\Integrations\IntegrationInterface;

/**
 * Registers frontend assets for the Checkout block.
 */
class Woo_Block_Checkout_Remove_Integration implements IntegrationInterface {

	/**
	 * Script/style handle.
	 *
	 * @var string
	 */
	private const HANDLE = 'woo-block-checkout-remove';

	/**
	 * Integration name.
	 *
	 * @return string
	 */
	public function get_name(): string {
		return 'woo-block-checkout-remove';
	}

	/**
	 * Register scripts and styles; add LiteSpeed exclude filters when present.
	 */
	public function initialize(): void {
		$this->register_assets();
		$this->register_litespeed_excludes();
	}

	/**
	 * Frontend script handles.
	 *
	 * @return string[]
	 */
	public function get_script_handles(): array {
		return array( self::HANDLE );
	}

	/**
	 * Editor script handles (none — frontend only).
	 *
	 * @return string[]
	 */
	public function get_editor_script_handles(): array {
		return array();
	}

	/**
	 * Client-side script data.
	 *
	 * @return array
	 */
	public function get_script_data(): array {
		return array();
	}

	/**
	 * Register script and style.
	 */
	private function register_assets(): void {
		$script_path = WOO_BLOCK_CHECKOUT_REMOVE_PATH . 'assets/js/checkout-remove-item.js';
		$style_path  = WOO_BLOCK_CHECKOUT_REMOVE_PATH . 'assets/css/checkout-remove-item.css';
		$script_ver  = file_exists( $script_path ) ? (string) filemtime( $script_path ) : WOO_BLOCK_CHECKOUT_REMOVE_VERSION;
		$style_ver   = file_exists( $style_path ) ? (string) filemtime( $style_path ) : WOO_BLOCK_CHECKOUT_REMOVE_VERSION;

		wp_register_script(
			self::HANDLE,
			WOO_BLOCK_CHECKOUT_REMOVE_URL . 'assets/js/checkout-remove-item.js',
			array(
				'wc-blocks-data-store',
				'wp-data',
				'wp-i18n',
				'wp-a11y',
			),
			$script_ver,
			true
		);

		wp_set_script_translations( self::HANDLE, 'woo-block-checkout-remove' );

		wp_register_style(
			self::HANDLE,
			WOO_BLOCK_CHECKOUT_REMOVE_URL . 'assets/css/checkout-remove-item.css',
			array(),
			$style_ver
		);

		wp_enqueue_style( self::HANDLE );
	}

	/**
	 * Keep this script out of LiteSpeed JS delay / defer / combine when Guest Mode is active.
	 */
	private function register_litespeed_excludes(): void {
		$add_exclude = static function ( $excludes ) {
			if ( ! is_array( $excludes ) ) {
				$excludes = array();
			}
			$needle = 'woo-block-checkout-remove';
			if ( ! in_array( $needle, $excludes, true ) ) {
				$excludes[] = $needle;
			}
			return $excludes;
		};

		add_filter( 'litespeed_optimize_js_excludes', $add_exclude );
		add_filter( 'litespeed_optm_js_defer_exc', $add_exclude );
		add_filter( 'litespeed_optm_gm_js_exc', $add_exclude );
	}
}
