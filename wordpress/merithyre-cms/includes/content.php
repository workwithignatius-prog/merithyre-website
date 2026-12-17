<?php
/**
 * Website content: every text, button, picture and list the team edits on the
 * "Edit website" screen, kept as one JSON document with a draft and a published copy.
 *
 * - The draft saves as people type. Nothing reaches the website until someone with the
 *   "Publish" permission (Marketing, Administrator) publishes it.
 * - Every publish is kept as a version (last 50), so any earlier version can be restored.
 * - defaults.json (in the plugin zip, built from the website's src/content/cms.json) fills in
 *   anything not edited yet, including new fields added to the website later.
 * - Sales can change the prices and the testimonials only.
 */

defined( 'ABSPATH' ) || exit;

const MH_CONTENT_VERSIONS = 50;

/** True for [a, b, c], false for { key: value }. */
function mh_is_list( $a ) {
	return is_array( $a ) && ( array() === $a || array_keys( $a ) === range( 0, count( $a ) - 1 ) );
}

function mh_content_defaults() {
	static $d = null;
	if ( null === $d ) {
		$file = MH_CMS_DIR . 'defaults.json';
		$d    = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null;
		$d    = is_array( $d ) ? $d : array();
	}
	return $d;
}

/**
 * $over on top of $base. Objects merge key by key; lists and plain values in $over win.
 * Keys the website no longer has (not in $base) are dropped.
 */
function mh_content_merge( $base, $over ) {
	if ( ! is_array( $base ) || mh_is_list( $base ) ) {
		if ( mh_is_list( $base ) && mh_is_list( $over ) && $base && is_array( $base[0] ) && ! mh_is_list( $base[0] ) ) {
			// A list of items: give every item the fields its default item (same place, else the first) has.
			$out = array();
			foreach ( $over as $i => $item ) {
				$shape = isset( $base[ $i ] ) && is_array( $base[ $i ] ) ? $base[ $i ] : $base[0];
				$out[] = is_array( $item ) ? mh_content_merge( $shape, $item ) : $item;
			}
			return $out;
		}
		return null === $over ? $base : $over;
	}
	if ( ! is_array( $over ) || mh_is_list( $over ) ) {
		return $base;
	}
	$out = array();
	foreach ( $base as $k => $v ) {
		$out[ $k ] = array_key_exists( $k, $over ) ? mh_content_merge( $v, $over[ $k ] ) : $v;
	}
	return $out;
}

/** 'draft' or 'live', complete (defaults filled in). */
function mh_content_get( $which = 'draft' ) {
	$stored = get_option( 'draft' === $which ? 'mh_content_draft' : 'mh_content_live', null );
	if ( 'draft' === $which && ! is_array( $stored ) ) {
		$stored = get_option( 'mh_content_live', null );
	}
	return mh_content_merge( mh_content_defaults(), is_array( $stored ) ? $stored : array() );
}

function mh_content_put( $which, array $doc ) {
	update_option( 'draft' === $which ? 'mh_content_draft' : 'mh_content_live', $doc, false );
}

function mh_content_meta() {
	return wp_parse_args(
		(array) get_option( 'mh_content_meta', array() ),
		array(
			'version'      => 0,
			'saved_by'     => '',
			'saved_at'     => '',
			'published_by' => '',
			'published_at' => '',
		)
	);
}

function mh_content_unpublished() {
	return wp_json_encode( mh_content_get( 'draft' ) ) !== wp_json_encode( mh_content_get( 'live' ) );
}

/** Parts of the content this user may change ('' = all of it). */
function mh_content_editable() {
	if ( current_user_can( 'mh_edit_website' ) ) {
		return array( '' );
	}
	$parts = array();
	if ( current_user_can( 'mh_edit_pricing' ) ) {
		$parts[] = 'pricing';
	}
	if ( current_user_can( 'mh_edit_testimonials' ) ) {
		$parts[] = 'testimonials';
	}
	return $parts;
}

function mh_content_can_edit( $path ) {
	foreach ( mh_content_editable() as $p ) {
		if ( '' === $p || $path === $p || 0 === strpos( $path, $p . '.' ) ) {
			return true;
		}
	}
	return false;
}

/** Plain JSON values only (text, numbers, on/off, lists); no script links. */
function mh_content_clean( $v, $depth = 0 ) {
	if ( $depth > 12 ) {
		return new WP_Error( 'mh_too_deep', 'That change is nested too deeply.' );
	}
	if ( is_array( $v ) ) {
		$out = array();
		foreach ( $v as $k => $item ) {
			$c = mh_content_clean( $item, $depth + 1 );
			if ( is_wp_error( $c ) ) {
				return $c;
			}
			$out[ is_int( $k ) ? $k : preg_replace( '/[^A-Za-z0-9_]/', '', (string) $k ) ] = $c;
		}
		return $out;
	}
	if ( is_string( $v ) ) {
		$v = wp_check_invalid_utf8( $v );
		if ( preg_match( '/^\s*(javascript|data|vbscript):/i', $v ) ) {
			return new WP_Error( 'mh_bad_link', 'That link is not allowed.' );
		}
		// Shown as plain text on the site (never as HTML), so no tag stripping is needed.
		return $v;
	}
	if ( is_bool( $v ) || is_int( $v ) || is_float( $v ) || null === $v ) {
		return $v;
	}
	return new WP_Error( 'mh_bad_value', 'That value can\'t be saved.' );
}

function mh_content_set( array &$doc, $path, $value ) {
	if ( '' === $path ) {
		$doc = is_array( $value ) ? $value : $doc;
		return;
	}
	$keys = explode( '.', $path );
	$ref  = &$doc;
	foreach ( array_slice( $keys, 0, -1 ) as $k ) {
		$k = ctype_digit( $k ) ? (int) $k : $k;
		if ( ! isset( $ref[ $k ] ) || ! is_array( $ref[ $k ] ) ) {
			$ref[ $k ] = array();
		}
		$ref = &$ref[ $k ];
	}
	$last         = end( $keys );
	$last         = ctype_digit( $last ) ? (int) $last : $last;
	$ref[ $last ] = $value;
}

/* ---- REST: merithyre/v1/editor ------------------------------------------------------------ */

function mh_editor_state() {
	$meta = mh_content_meta();
	return array(
		'draft'       => mh_content_get( 'draft' ),
		'editable'    => mh_content_editable(),
		'canPublish'  => current_user_can( 'mh_publish_site' ),
		'unpublished' => mh_content_unpublished(),
		'meta'        => $meta,
	);
}

add_action(
	'rest_api_init',
	function () {
		$can_edit    = function () {
			return (bool) mh_content_editable();
		};
		$can_publish = function () {
			return current_user_can( 'mh_publish_site' );
		};

		register_rest_route(
			'merithyre/v1',
			'/editor',
			array(
				'methods'             => 'GET',
				'permission_callback' => $can_edit,
				'callback'            => 'mh_editor_state',
			)
		);

		register_rest_route(
			'merithyre/v1',
			'/editor/save',
			array(
				'methods'             => 'POST',
				'permission_callback' => $can_edit,
				'callback'            => function ( WP_REST_Request $r ) {
					$patches = $r->get_param( 'patches' );
					if ( ! is_array( $patches ) || ! $patches ) {
						return new WP_Error( 'mh_nothing', 'Nothing to save.', array( 'status' => 400 ) );
					}
					$doc = mh_content_get( 'draft' );
					foreach ( $patches as $p ) {
						$path = isset( $p['path'] ) ? (string) $p['path'] : null;
						if ( null === $path || ! preg_match( '/^([A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*)?$/', $path ) || ! array_key_exists( 'value', (array) $p ) ) {
							return new WP_Error( 'mh_bad_patch', 'That change could not be read.', array( 'status' => 400 ) );
						}
						if ( ! mh_content_can_edit( $path ) ) {
							return new WP_Error( 'mh_forbidden', 'You can\'t change that part of the website.', array( 'status' => 403 ) );
						}
						$value = mh_content_clean( $p['value'] );
						if ( is_wp_error( $value ) ) {
							$value->add_data( array( 'status' => 400 ) );
							return $value;
						}
						mh_content_set( $doc, $path, $value );
					}
					$doc = mh_content_merge( mh_content_defaults(), $doc );
					if ( strlen( (string) wp_json_encode( $doc ) ) > 2000000 ) {
						return new WP_Error( 'mh_too_big', 'The website content is too large to save.', array( 'status' => 400 ) );
					}
					mh_content_put( 'draft', $doc );
					$meta             = mh_content_meta();
					$meta['version']  = (int) $meta['version'] + 1;
					$meta['saved_by'] = wp_get_current_user()->display_name;
					$meta['saved_at'] = gmdate( 'c' );
					update_option( 'mh_content_meta', $meta, false );
					return array(
						'meta'        => $meta,
						'unpublished' => mh_content_unpublished(),
					);
				},
			)
		);

		register_rest_route(
			'merithyre/v1',
			'/editor/publish',
			array(
				'methods'             => 'POST',
				'permission_callback' => $can_publish,
				'callback'            => function () {
					$doc  = mh_content_get( 'draft' );
					$user = wp_get_current_user();
					mh_content_put( 'live', $doc );
					mh_content_put( 'draft', $doc );
					$meta                 = mh_content_meta();
					$meta['published_by'] = $user->display_name;
					$meta['published_at'] = gmdate( 'c' );
					update_option( 'mh_content_meta', $meta, false );
					mh_content_save_version( $doc, 'Published' );
					mh_publish_dispatch( 'Website edited by ' . $user->display_name );
					return array(
						'meta'        => $meta,
						'unpublished' => false,
						'publish'     => get_option( 'mh_publish_last' ),
					);
				},
			)
		);

		register_rest_route(
			'merithyre/v1',
			'/editor/discard',
			array(
				'methods'             => 'POST',
				'permission_callback' => $can_publish,
				'callback'            => function () {
					mh_content_put( 'draft', mh_content_get( 'live' ) );
					return mh_editor_state();
				},
			)
		);

		register_rest_route(
			'merithyre/v1',
			'/editor/versions',
			array(
				'methods'             => 'GET',
				'permission_callback' => $can_publish,
				'callback'            => function () {
					$out = array();
					foreach ( get_posts( array( 'post_type' => 'mh_version', 'post_status' => 'private', 'numberposts' => MH_CONTENT_VERSIONS ) ) as $v ) {
						$out[] = array(
							'id'   => $v->ID,
							'date' => get_post_time( 'c', true, $v ),
							'who'  => get_the_author_meta( 'display_name', $v->post_author ),
							'note' => $v->post_title,
						);
					}
					return $out;
				},
			)
		);

		register_rest_route(
			'merithyre/v1',
			'/editor/restore',
			array(
				'methods'             => 'POST',
				'permission_callback' => $can_publish,
				'callback'            => function ( WP_REST_Request $r ) {
					$v   = get_post( (int) $r->get_param( 'id' ) );
					$doc = $v && 'mh_version' === $v->post_type ? json_decode( $v->post_content, true ) : null;
					if ( ! is_array( $doc ) ) {
						return new WP_Error( 'mh_no_version', 'That version was not found.', array( 'status' => 404 ) );
					}
					mh_content_put( 'draft', mh_content_merge( mh_content_defaults(), $doc ) );
					return mh_editor_state();
				},
			)
		);
	}
);

/* ---- Published versions -------------------------------------------------------------------- */

add_action(
	'init',
	function () {
		register_post_type(
			'mh_version',
			array(
				'public'       => false,
				'show_ui'      => false,
				'rewrite'      => false,
				'query_var'    => false,
				'can_export'   => true,
				'supports'     => array( 'title', 'author' ),
				'capabilities' => array( 'create_posts' => 'do_not_allow' ),
			)
		);
	}
);

function mh_content_save_version( array $doc, $note ) {
	wp_insert_post(
		wp_slash(
			array(
				'post_type'    => 'mh_version',
				'post_status'  => 'private',
				'post_title'   => $note,
				'post_content' => wp_json_encode( $doc ),
				'post_author'  => get_current_user_id(),
			)
		)
	);
	$old = get_posts(
		array(
			'post_type'   => 'mh_version',
			'post_status' => 'private',
			'numberposts' => -1,
			'offset'      => MH_CONTENT_VERSIONS,
			'fields'      => 'ids',
		)
	);
	foreach ( $old as $id ) {
		wp_delete_post( $id, true );
	}
}
