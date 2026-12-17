<?php
/**
 * GET /wp-json/merithyre/v1/export
 *
 * Everything the website build needs, as one JSON document: the published "Edit website"
 * content, every published blog post and every published page. Only published,
 * public content is included, so the endpoint needs no login.
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'merithyre/v1',
			'/export',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => 'mh_cms_export',
			)
		);
	}
);

function mh_str( $v ) {
	return is_scalar( $v ) ? trim( (string) $v ) : '';
}

function mh_plain( $html ) {
	return trim( html_entity_decode( wp_strip_all_tags( (string) $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
}

/** Rendered post body, as on a normal WordPress page (blocks, embeds, image sizes). */
function mh_render_content( WP_Post $post ) {
	$GLOBALS['post'] = $post; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
	setup_postdata( $post );
	$html = apply_filters( 'the_content', $post->post_content );
	wp_reset_postdata();
	return $html;
}

function mh_image( $attachment_id ) {
	$attachment_id = (int) $attachment_id;
	if ( ! $attachment_id ) {
		return null;
	}
	$src = wp_get_attachment_image_src( $attachment_id, 'full' );
	if ( ! $src ) {
		return null;
	}
	return array(
		'url'    => $src[0],
		'width'  => (int) $src[1],
		'height' => (int) $src[2],
		'alt'    => mh_str( get_post_meta( $attachment_id, '_wp_attachment_image_alt', true ) ),
	);
}

function mh_cms_export() {
	$posts = array();
	$query = get_posts(
		array(
			'post_type'        => 'post',
			'post_status'      => 'publish',
			'posts_per_page'   => -1,
			'orderby'          => 'date',
			'order'            => 'DESC',
			'suppress_filters' => false,
		)
	);
	foreach ( $query as $post ) {
		$cats    = get_the_category( $post->ID );
		$cat     = $cats ? $cats[0] : null;
		$excerpt = has_excerpt( $post ) ? $post->post_excerpt : wp_trim_words( mh_plain( $post->post_content ), 30, '...' );
		$posts[] = array(
			'id'          => $post->ID,
			'slug'        => $post->post_name,
			'title'       => mh_plain( get_the_title( $post ) ),
			'date'        => get_the_date( 'Y-m-d', $post ),
			'modified'    => get_the_modified_date( 'Y-m-d', $post ),
			'excerpt'     => mh_plain( $excerpt ),
			'seoTitle'    => mh_str( get_post_meta( $post->ID, 'seo_title', true ) ),
			'description' => mh_str( get_post_meta( $post->ID, 'seo_description', true ) ),
			'category'    => $cat ? array(
				'name' => html_entity_decode( $cat->name, ENT_QUOTES | ENT_HTML5, 'UTF-8' ),
				'slug' => $cat->slug,
			) : null,
			'image'       => mh_image( get_post_thumbnail_id( $post ) ),
			'html'        => mh_render_content( $post ),
		);
	}

	$pages = array();
	$query = get_posts(
		array(
			'post_type'      => 'page',
			'post_status'    => 'publish',
			'posts_per_page' => -1,
		)
	);
	foreach ( $query as $page ) {
		$pages[] = array(
			'id'          => $page->ID,
			'slug'        => $page->post_name,
			'title'       => mh_plain( get_the_title( $page ) ),
			'modified'    => get_the_modified_date( 'Y-m-d', $page ),
			'summary'     => mh_str( get_post_meta( $page->ID, 'page_summary', true ) ),
			'description' => mh_str( get_post_meta( $page->ID, 'page_seo_description', true ) ),
			'html'        => mh_render_content( $page ),
		);
	}

	$response = new WP_REST_Response(
		array(
			'version'     => 2,
			'generatedAt' => gmdate( 'c' ),
			'siteUrl'     => mh_site_url(),
			'posts'       => $posts,
			'pages'       => $pages,
			// What "Edit website" publishes: every text, button, picture and list (see content.php).
			'content'     => mh_content_get( 'live' ),
		)
	);
	$response->header( 'Cache-Control', 'no-store' );
	return $response;
}
