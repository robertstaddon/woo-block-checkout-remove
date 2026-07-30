/**
 * Inject cart-style remove buttons into the Checkout block order summary.
 */
( function () {
	'use strict';

	var CART_STORE = 'wc/store/cart';
	var BUTTON_CLASS = 'woo-block-checkout-remove__button';
	var ROOT_SELECTORS = [
		'.wp-block-woocommerce-checkout-order-summary-cart-items-block',
		'.wp-block-woocommerce-checkout-order-summary-block',
		'.wc-block-components-order-summary__content',
	];
	var SUMMARY_SELECTOR = '.wc-block-components-order-summary';
	var ITEM_SELECTOR = '.wc-block-components-order-summary-item';
	var IMAGE_SELECTOR = '.wc-block-components-order-summary-item__image';
	var SKELETON_SELECTOR = '.wc-block-components-skeleton';
	var TRASH_SVG =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M12 5.5A2.25 2.25 0 0 0 9.878 7h4.244A2.251 2.251 0 0 0 12 5.5ZM12 4a3.751 3.751 0 0 0-3.675 3H5v1.5h1.27l.818 8.997a2.75 2.75 0 0 0 2.739 2.501h4.347a2.75 2.75 0 0 0 2.738-2.5L17.73 8.5H19V7h-3.325A3.751 3.751 0 0 0 12 4Zm4.224 4.5H7.776l.806 8.861a1.25 1.25 0 0 0 1.245 1.137h4.347a1.25 1.25 0 0 0 1.245-1.137l.805-8.861Z"/></svg>';

	var observedRoot = null;
	var rootObserver = null;
	var documentObserver = null;
	var clickRoot = null;
	var syncScheduled = false;
	var retryTimer = null;

	function decodeEntities( text ) {
		var textarea = document.createElement( 'textarea' );
		textarea.innerHTML = text || '';
		return textarea.value;
	}

	function getCartSelect() {
		if ( ! window.wp || ! window.wp.data || ! window.wp.data.select ) {
			return null;
		}
		return window.wp.data.select( CART_STORE );
	}

	function getCartDispatch() {
		if ( ! window.wp || ! window.wp.data || ! window.wp.data.dispatch ) {
			return null;
		}
		return window.wp.data.dispatch( CART_STORE );
	}

	function getCartItems() {
		var select = getCartSelect();
		if ( ! select || typeof select.getCartData !== 'function' ) {
			return [];
		}
		var data = select.getCartData();
		return data && Array.isArray( data.items ) ? data.items : [];
	}

	function isItemPendingDelete( key ) {
		var select = getCartSelect();
		if ( ! select || typeof select.isItemPendingDelete !== 'function' ) {
			return false;
		}
		return !! select.isItemPendingDelete( key );
	}

	/**
	 * Prefer the Checkout order-summary cart-items block so we do not bind to
	 * Smart Coupons panels that reuse .wc-block-components-order-summary.
	 */
	function findSummaryRoot() {
		var i;
		var el;
		for ( i = 0; i < ROOT_SELECTORS.length; i++ ) {
			el = document.querySelector( ROOT_SELECTORS[ i ] );
			if ( el ) {
				return el;
			}
		}
		return document.querySelector( SUMMARY_SELECTOR );
	}

	function isSkeletonRow( row ) {
		return !!( row.closest && row.closest( SKELETON_SELECTOR ) );
	}

	function scheduleSync() {
		if ( syncScheduled ) {
			return;
		}
		syncScheduled = true;
		requestAnimationFrame( function () {
			syncScheduled = false;
			syncRemoveButtons();
		} );

		if ( retryTimer ) {
			window.clearTimeout( retryTimer );
		}
		retryTimer = window.setTimeout( function () {
			retryTimer = null;
			syncRemoveButtons();
		}, 50 );
	}

	function onRootClick( event ) {
		var button = event.target.closest
			? event.target.closest( '.' + BUTTON_CLASS )
			: null;
		if ( ! button || ! clickRoot.contains( button ) ) {
			return;
		}

		event.preventDefault();

		var key = button.getAttribute( 'data-cart-item-key' );
		if ( ! key || button.disabled || isItemPendingDelete( key ) ) {
			return;
		}

		var dispatch = getCartDispatch();
		if ( ! dispatch || typeof dispatch.removeItemFromCart !== 'function' ) {
			return;
		}

		var name = button.getAttribute( 'data-cart-item-name' ) || '';
		dispatch.removeItemFromCart( key );

		if ( window.wp && window.wp.a11y && typeof window.wp.a11y.speak === 'function' ) {
			var message = window.wp.i18n.sprintf(
				/* translators: %s: product name */
				window.wp.i18n.__(
					'%s has been removed from your cart.',
					'woo-block-checkout-remove'
				),
				name
			);
			window.wp.a11y.speak( message );
		}

		scheduleSync();
	}

	function ensureClickDelegation( root ) {
		if ( clickRoot === root ) {
			return;
		}
		if ( clickRoot ) {
			clickRoot.removeEventListener( 'click', onRootClick );
		}
		clickRoot = root;
		clickRoot.addEventListener( 'click', onRootClick );
	}

	function ensureButton( imageEl, item ) {
		var existing = imageEl.querySelector( '.' + BUTTON_CLASS );
		var pending = isItemPendingDelete( item.key );
		var decodedName = decodeEntities( item.name || '' );
		var ariaLabel = window.wp.i18n.sprintf(
			/* translators: %s: product name */
			window.wp.i18n.__( 'Remove "%s" from cart', 'woo-block-checkout-remove' ),
			decodedName
		);

		if ( existing ) {
			if ( existing.getAttribute( 'data-cart-item-key' ) !== item.key ) {
				existing.setAttribute( 'data-cart-item-key', item.key );
			}
			existing.setAttribute( 'data-cart-item-name', decodedName );
			existing.setAttribute( 'aria-label', ariaLabel );
			existing.disabled = pending;
			imageEl.classList.toggle( 'woo-block-checkout-remove__image--pending', pending );
			return;
		}

		var button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'wc-block-cart-item__remove-link ' + BUTTON_CLASS;
		button.setAttribute( 'data-cart-item-key', item.key );
		button.setAttribute( 'data-cart-item-name', decodedName );
		button.setAttribute( 'aria-label', ariaLabel );
		button.innerHTML = TRASH_SVG;
		button.disabled = pending;
		imageEl.appendChild( button );
		imageEl.classList.toggle( 'woo-block-checkout-remove__image--pending', pending );
	}

	function getRealItemRows( root ) {
		var rows = root.querySelectorAll( ITEM_SELECTOR );
		var real = [];
		var i;
		for ( i = 0; i < rows.length; i++ ) {
			if ( ! isSkeletonRow( rows[ i ] ) ) {
				real.push( rows[ i ] );
			}
		}
		return real;
	}

	function syncRemoveButtons() {
		var root = findSummaryRoot();
		if ( ! root ) {
			return;
		}

		attachRootObserver( root );
		ensureClickDelegation( root );

		var items = getCartItems();
		var rows = getRealItemRows( root );
		var i;
		var item;
		var imageEl;

		for ( i = 0; i < rows.length; i++ ) {
			item = items[ i ];
			if ( ! item || ! item.key ) {
				continue;
			}
			imageEl = rows[ i ].querySelector( IMAGE_SELECTOR );
			if ( ! imageEl || isSkeletonRow( imageEl ) ) {
				continue;
			}
			ensureButton( imageEl, item );
		}
	}

	function attachRootObserver( root ) {
		if ( observedRoot === root && rootObserver ) {
			return;
		}

		if ( rootObserver ) {
			rootObserver.disconnect();
			rootObserver = null;
		}

		observedRoot = root;
		rootObserver = new MutationObserver( scheduleSync );
		rootObserver.observe( root, {
			childList: true,
			subtree: true,
		} );

		if ( documentObserver ) {
			documentObserver.disconnect();
			documentObserver = null;
		}
	}

	function waitForSummary() {
		var root = findSummaryRoot();
		if ( root ) {
			syncRemoveButtons();
			return;
		}

		documentObserver = new MutationObserver( function () {
			if ( findSummaryRoot() ) {
				scheduleSync();
			}
		} );
		documentObserver.observe( document.documentElement, {
			childList: true,
			subtree: true,
		} );
	}

	function subscribeToCart() {
		if ( ! window.wp || ! window.wp.data || typeof window.wp.data.subscribe !== 'function' ) {
			return;
		}
		window.wp.data.subscribe( scheduleSync );
	}

	function init() {
		if ( ! getCartSelect() || ! getCartDispatch() ) {
			return;
		}
		waitForSummary();
		subscribeToCart();
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
} )();
