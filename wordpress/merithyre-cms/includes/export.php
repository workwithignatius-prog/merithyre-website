<?php
/**
 * GET /wp-json/merithyre/v1/export
 *
 * Everything the website build needs, as one JSON document: the Website, Pricing and
 * Testimonials screens, every published blog post and every published page. Only published,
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

/** Text area with one item per line -> list of non-empty lines. */
function mh_lines( $text ) {
	$out = array();
	foreach ( preg_split( '/\r\n|\r|\n/', (string) $text ) as $line ) {
		$line = trim( $line );
		if ( '' !== $line ) {
			$out[] = $line;
		}
	}
	return $out;
}

function mh_str( $v ) {
	return is_scalar( $v ) ? trim( (string) $v ) : '';
}

function mh_num( $v ) {
	return is_numeric( $v ) ? $v + 0 : 0;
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

function mh_cms_export_settings() {
	$w = MH_WEBSITE;
	$p = MH_PRICING;

	$announcement = array();
	foreach ( (array) get_field( 'announcement', $w ) as $row ) {
		if ( is_array( $row ) && mh_str( $row['text'] ?? '' ) !== '' ) {
			$announcement[] = array(
				'text' => mh_str( $row['text'] ),
				'href' => mh_str( $row['link'] ?? '' ),
			);
		}
	}

	$plans = array();
	foreach ( array( 'starter', 'growth', 'scale' ) as $id ) {
		$g       = (array) get_field( $id, $p );
		$plans[] = array(
			'id'       => $id,
			'name'     => mh_str( $g['name'] ?? '' ),
			'blurb'    => mh_str( $g['blurb'] ?? '' ),
			'monthly'  => mh_num( $g['monthly'] ?? 0 ),
			'annual'   => mh_num( $g['annual'] ?? 0 ),
			'users'    => (int) mh_num( $g['users'] ?? 0 ),
			'tag'      => mh_str( $g['tag'] ?? '' ),
			'featured' => ! empty( $g['featured'] ),
			'features' => mh_lines( $g['features'] ?? '' ),
		);
	}
	$e = (array) get_field( 'enterprise', $p );

	$add_ons = array();
	foreach ( (array) get_field( 'add_ons', $p ) as $row ) {
		if ( is_array( $row ) && mh_str( $row['name'] ?? '' ) !== '' ) {
			$add_ons[] = array(
				'name'   => mh_str( $row['name'] ),
				'detail' => mh_str( $row['detail'] ?? '' ),
				'price'  => mh_num( $row['price'] ?? 0 ),
			);
		}
	}

	$faqs = array();
	foreach ( (array) get_field( 'faqs', $p ) as $row ) {
		if ( is_array( $row ) && mh_str( $row['question'] ?? '' ) !== '' ) {
			$faqs[] = array(
				'q' => mh_str( $row['question'] ),
				'a' => mh_str( $row['answer'] ?? '' ),
			);
		}
	}

	$testimonials = array();
	foreach ( (array) get_field( 'testimonials', MH_TESTIMONIALS ) as $row ) {
		if ( is_array( $row ) && mh_str( $row['quote'] ?? '' ) !== '' ) {
			$testimonials[] = array(
				'quote'   => mh_str( $row['quote'] ),
				'author'  => mh_str( $row['author'] ?? '' ),
				'company' => mh_str( $row['company'] ?? '' ),
			);
		}
	}

	return array(
		'settings'     => array(
			'description'  => mh_str( get_field( 'description', $w ) ),
			'contact'      => array(
				'phone'   => mh_str( get_field( 'phone', $w ) ),
				'email'   => mh_str( get_field( 'email', $w ) ),
				'address' => mh_lines( get_field( 'address', $w ) ),
			),
			'socials'      => array(
				'linkedin' => mh_str( get_field( 'linkedin', $w ) ),
				'x'        => mh_str( get_field( 'x', $w ) ),
				'facebook' => mh_str( get_field( 'facebook', $w ) ),
				'youtube'  => mh_str( get_field( 'youtube', $w ) ),
			),
			'announcement' => $announcement,
			'leadPopup'    => array(
				'enabled'       => (bool) get_field( 'popup_enabled', $w ),
				'delaySeconds'  => max( 1, (int) mh_num( get_field( 'popup_delay', $w ) ) ),
				'reopenSeconds' => max( 5, (int) mh_num( get_field( 'popup_reopen', $w ) ) ),
				'eyebrow'       => mh_str( get_field( 'popup_eyebrow', $w ) ),
				'title'         => mh_str( get_field( 'popup_title', $w ) ),
				'body'          => mh_str( get_field( 'popup_body', $w ) ),
				'button'        => mh_str( get_field( 'popup_button', $w ) ),
				'perks'         => mh_lines( get_field( 'popup_perks', $w ) ),
				'thanks'        => mh_str( get_field( 'popup_thanks', $w ) ),
			),
		),
		'pricing'      => array(
			'trialCredit'   => mh_num( get_field( 'trial_credit', $p ) ),
			'trialFeatures' => mh_lines( get_field( 'trial_features', $p ) ),
			'plans'         => $plans,
			'enterprise'    => array(
				'name'     => mh_str( $e['name'] ?? '' ),
				'blurb'    => mh_str( $e['blurb'] ?? '' ),
				'from'     => mh_num( $e['from'] ?? 0 ),
				'features' => mh_lines( $e['features'] ?? '' ),
			),
			'addOns'        => $add_ons,
			'faqs'          => $faqs,
		),
		'testimonials' => $testimonials,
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
			'seoTitle'    => mh_str( get_field( 'seo_title', $post->ID ) ),
			'description' => mh_str( get_field( 'seo_description', $post->ID ) ),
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
			'summary'     => mh_str( get_field( 'page_summary', $page->ID ) ),
			'description' => mh_str( get_field( 'page_seo_description', $page->ID ) ),
			'html'        => mh_render_content( $page ),
		);
	}

	$response = new WP_REST_Response(
		array_merge(
			array(
				'version'     => 1,
				'generatedAt' => gmdate( 'c' ),
				'siteUrl'     => mh_site_url(),
				'posts'       => $posts,
				'pages'       => $pages,
			),
			mh_cms_export_settings()
		)
	);
	$response->header( 'Cache-Control', 'no-store' );
	return $response;
}
