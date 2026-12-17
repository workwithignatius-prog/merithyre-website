<?php
/**
 * Headless mode: this WordPress is only the editor. Visitors who land on it are sent to the
 * live site, search engines are told not to index it, "View post" links point at the live
 * site, and comments are off (the website has none).
 */

defined( 'ABSPATH' ) || exit;

/** Where a published post or page lives on the website. */
function mh_site_path( WP_Post $post ) {
	if ( 'post' === $post->post_type ) {
		return '/blog/' . $post->post_name . '/';
	}
	if ( 'page' === $post->post_type ) {
		return '/' . get_page_uri( $post ) . '/';
	}
	return '/';
}

// Front end -> the live site. Logged-in previews still render here.
add_action(
	'template_redirect',
	function () {
		if ( is_preview() || is_user_logged_in() && isset( $_GET['preview'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$path = '/';
		if ( is_singular( array( 'post', 'page' ) ) ) {
			$path = mh_site_path( get_queried_object() );
		} elseif ( is_home() || is_archive() || is_search() ) {
			$path = '/blog/';
		}
		wp_redirect( mh_site_url() . $path, 301 ); // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect
		exit;
	}
);

add_filter( 'wp_robots', 'wp_robots_no_robots' );
add_filter( 'pre_option_blog_public', '__return_zero' );

// "View post", the permalink under the title and similar links: the live site.
add_filter(
	'post_link',
	function ( $link, $post ) {
		return 'publish' === $post->post_status ? mh_site_url() . mh_site_path( $post ) : $link;
	},
	10,
	2
);
add_filter(
	'page_link',
	function ( $link, $post_id ) {
		$post = get_post( $post_id );
		return $post && 'publish' === $post->post_status ? mh_site_url() . mh_site_path( $post ) : $link;
	},
	10,
	2
);
// Previews stay on this WordPress.
add_filter(
	'preview_post_link',
	function ( $link, $post ) {
		$key = 'page' === $post->post_type ? 'page_id' : 'p';
		return add_query_arg( array( $key => $post->ID, 'preview' => 'true' ), home_url( '/' ) );
	},
	10,
	2
);

// No comments.
add_filter( 'comments_open', '__return_false', 20 );
add_filter( 'pings_open', '__return_false', 20 );
add_action(
	'admin_menu',
	function () {
		remove_menu_page( 'edit-comments.php' );
	}
);
add_action(
	'admin_bar_menu',
	function ( WP_Admin_Bar $bar ) {
		$bar->remove_node( 'comments' );
	},
	999
);
add_action(
	'init',
	function () {
		remove_post_type_support( 'post', 'comments' );
		remove_post_type_support( 'post', 'trackbacks' );
		remove_post_type_support( 'page', 'comments' );
	},
	100
);
