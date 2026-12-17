<?php
/**
 * "Search and sharing" box under the editor of blog posts and pages: the title and description
 * Google shows, and (pages) the summary under the page title. Stored as post meta:
 * seo_title, seo_description (posts); page_summary, page_seo_description (pages).
 */

defined( 'ABSPATH' ) || exit;

function mh_seo_fields( $post_type ) {
	if ( 'post' === $post_type ) {
		return array(
			'seo_title'       => array( 'Title in Google', 'Leave empty to use the post title. Up to 60 characters.', 60, false ),
			'seo_description' => array( 'Description in Google and when shared', 'One or two sentences that make people want to click. Up to 160 characters.', 160, true ),
		);
	}
	if ( 'page' === $post_type ) {
		return array(
			'page_summary'         => array( 'Summary under the title', 'One sentence shown under the page title.', 0, true ),
			'page_seo_description' => array( 'Description in Google and when shared', 'Up to 160 characters.', 160, true ),
		);
	}
	return array();
}

add_action(
	'init',
	function () {
		foreach ( array( 'post', 'page' ) as $type ) {
			foreach ( array_keys( mh_seo_fields( $type ) ) as $key ) {
				register_post_meta(
					$type,
					$key,
					array(
						'type'              => 'string',
						'single'            => true,
						'show_in_rest'      => true,
						'sanitize_callback' => 'sanitize_textarea_field',
						'auth_callback'     => function ( $allowed, $meta_key, $post_id ) {
							return current_user_can( 'edit_post', $post_id );
						},
					)
				);
			}
		}
	}
);

add_action(
	'add_meta_boxes',
	function ( $post_type ) {
		if ( mh_seo_fields( $post_type ) ) {
			add_meta_box( 'mh_seo', 'Search and sharing', 'mh_seo_box', $post_type, 'normal', 'high' );
		}
	}
);

function mh_seo_box( WP_Post $post ) {
	wp_nonce_field( 'mh_seo', 'mh_seo_nonce' );
	echo '<div class="mh-seo">';
	foreach ( mh_seo_fields( $post->post_type ) as $key => $f ) {
		list( $label, $help, $max, $long ) = $f;
		$value = (string) get_post_meta( $post->ID, $key, true );
		printf( '<p><label for="%1$s"><strong>%2$s</strong></label><br>', esc_attr( $key ), esc_html( $label ) );
		if ( $long ) {
			printf( '<textarea id="%1$s" name="%1$s" rows="3" class="widefat" data-max="%3$d">%2$s</textarea>', esc_attr( $key ), esc_textarea( $value ), (int) $max );
		} else {
			printf( '<input id="%1$s" name="%1$s" type="text" class="widefat" value="%2$s" data-max="%3$d">', esc_attr( $key ), esc_attr( $value ), (int) $max );
		}
		printf( '<span class="description">%s</span>', esc_html( $help ) );
		if ( $max ) {
			echo ' <span class="mh-count description"></span>';
		}
		echo '</p>';
	}
	echo '</div>';
	?>
	<script>
	document.querySelectorAll('.mh-seo [data-max]').forEach(function (f) {
		var max = +f.dataset.max, out = f.parentNode.querySelector('.mh-count');
		if (!max || !out) return;
		function upd() { var n = f.value.length; out.textContent = n + ' / ' + max + (n > max ? ' (too long, Google will cut it)' : ''); out.style.color = n > max ? '#b32d2e' : ''; }
		f.addEventListener('input', upd); upd();
	});
	</script>
	<?php
}

add_action(
	'save_post',
	function ( $post_id, $post ) {
		if ( ! isset( $_POST['mh_seo_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['mh_seo_nonce'] ) ), 'mh_seo' ) ) {
			return;
		}
		if ( wp_is_post_revision( $post_id ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		foreach ( array_keys( mh_seo_fields( $post->post_type ) ) as $key ) {
			if ( isset( $_POST[ $key ] ) ) {
				update_post_meta( $post_id, $key, sanitize_textarea_field( wp_unslash( $_POST[ $key ] ) ) );
			}
		}
	},
	10,
	2
);
