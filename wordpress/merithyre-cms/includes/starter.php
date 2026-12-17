<?php
/**
 * Tools > Import website content: copies the blog posts, legal pages and their images from the
 * current website (starter/content.json and starter/images/, packed into the plugin zip) into
 * WordPress. Runs a few posts at a time so it never hits the host's time limit, and skips
 * anything already imported, so it is safe to run again.
 */

defined( 'ABSPATH' ) || exit;

function mh_starter_file() {
	return MH_CMS_DIR . 'starter/content.json';
}

function mh_starter() {
	static $data = null;
	if ( null === $data ) {
		$file = mh_starter_file();
		$data = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : false;
	}
	return is_array( $data ) ? $data : null;
}

add_action(
	'admin_menu',
	function () {
		if ( mh_starter() ) {
			add_management_page( 'Import website content', 'Import website content', 'manage_options', 'mh-import', 'mh_starter_page' );
		}
	}
);

/** The import, as a list of steps: one per post or page. */
function mh_starter_steps() {
	$s     = mh_starter();
	$steps = array();
	foreach ( $s['pages'] as $i => $p ) {
		$steps[] = array( 'page', $i );
	}
	foreach ( $s['posts'] as $i => $p ) {
		$steps[] = array( 'post', $i );
	}
	return $steps;
}

function mh_starter_page() {
	$s     = mh_starter();
	$done  = (array) get_option( 'mh_starter_done', array() );
	$total = count( mh_starter_steps() );
	?>
	<div class="wrap">
		<h1>Import website content</h1>
		<p style="max-width:720px">Copies the content of the current merithyre.ai into this WordPress: <strong><?php echo count( $s['posts'] ); ?> blog posts</strong> with their categories, cover images, inline images and SEO fields, and the <strong><?php echo count( $s['pages'] ); ?> legal pages</strong>. Anything already here with the same address is left alone, so you can run it again safely.</p>
		<p><button type="button" class="button button-primary" id="mh-import-start"<?php disabled( count( $done ) >= $total ); ?>>
			<?php echo count( $done ) >= $total ? 'Everything is imported' : ( $done ? 'Continue the import' : 'Import content' ); ?>
		</button></p>
		<p id="mh-import-status" aria-live="polite"><?php echo esc_html( sprintf( '%d of %d items imported.', count( $done ), $total ) ); ?></p>
		<progress id="mh-import-bar" max="<?php echo (int) $total; ?>" value="<?php echo count( $done ); ?>" style="width:100%;max-width:520px;height:18px"></progress>
		<ul id="mh-import-log" style="max-width:720px"></ul>
	</div>
	<script>
	(function () {
		var btn = document.getElementById('mh-import-start');
		var status = document.getElementById('mh-import-status');
		var bar = document.getElementById('mh-import-bar');
		var log = document.getElementById('mh-import-log');
		function step() {
			var body = new URLSearchParams({ action: 'mh_import_batch', _ajax_nonce: <?php echo wp_json_encode( wp_create_nonce( 'mh_import' ) ); ?> });
			fetch(ajaxurl, { method: 'POST', credentials: 'same-origin', body: body })
				.then(function (r) { return r.json(); })
				.then(function (r) {
					if (!r.success) { throw new Error(r.data || 'The import stopped.'); }
					(r.data.log || []).forEach(function (line) { var li = document.createElement('li'); li.textContent = line; log.appendChild(li); });
					bar.value = r.data.done;
					status.textContent = r.data.done + ' of ' + r.data.total + ' items imported.';
					if (r.data.done < r.data.total) { step(); } else { status.textContent = 'Done. ' + r.data.total + ' items imported. Next: Settings > Website publishing.'; btn.textContent = 'Everything is imported'; }
				})
				.catch(function (e) { status.textContent = e.message + ' Click the button to continue.'; btn.disabled = false; });
		}
		btn.addEventListener('click', function () { btn.disabled = true; status.textContent = 'Importing...'; step(); });
	})();
	</script>
	<?php
}

add_action(
	'wp_ajax_mh_import_batch',
	function () {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( 'Only administrators can import content.', 403 );
		}
		check_ajax_referer( 'mh_import' );
		if ( ! defined( 'MH_CMS_IMPORTING' ) ) {
			define( 'MH_CMS_IMPORTING', true ); // One publish at the end, not one per post.
		}
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		if ( function_exists( 'set_time_limit' ) ) {
			@set_time_limit( 120 ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
		}

		$steps = mh_starter_steps();
		$done  = (array) get_option( 'mh_starter_done', array() );
		$log   = array();
		$start = microtime( true );

		if ( ! $done ) {
			mh_starter_remove_samples( $log );
		}
		foreach ( $steps as $step ) {
			$id = $step[0] . ':' . $step[1];
			if ( in_array( $id, $done, true ) ) {
				continue;
			}
			try {
				$log[] = 'page' === $step[0] ? mh_starter_import_page( $step[1] ) : mh_starter_import_post( $step[1] );
			} catch ( Exception $e ) {
				wp_send_json_error( $e->getMessage() );
			}
			$done[] = $id;
			update_option( 'mh_starter_done', $done, false );
			if ( microtime( true ) - $start > 15 ) {
				break; // Next batch in the next request.
			}
		}

		if ( count( $done ) >= count( $steps ) && ! get_option( 'mh_starter_published' ) ) {
			update_option( 'mh_starter_published', 1, false );
			mh_publish_dispatch( 'Imported the website content' );
		}
		wp_send_json_success(
			array(
				'done'  => count( $done ),
				'total' => count( $steps ),
				'log'   => array_values( array_filter( $log ) ),
			)
		);
	}
);

/** WordPress's "Hello world!" post and "Sample Page", if nobody has changed them. */
function mh_starter_remove_samples( array &$log ) {
	foreach ( array( array( 'hello-world', 'post' ), array( 'sample-page', 'page' ) ) as $sample ) {
		$p = get_page_by_path( $sample[0], OBJECT, $sample[1] );
		if ( $p && $p->post_date === $p->post_modified ) {
			wp_trash_post( $p->ID );
			$log[] = 'Moved the WordPress sample "' . $p->post_title . '" to the trash.';
		}
	}
}

/** Upload one image from starter/images (once) and return its attachment ID. */
function mh_starter_image( $src, $parent = 0 ) {
	$map = (array) get_option( 'mh_starter_images', array() );
	if ( ! empty( $map[ $src ] ) && get_post( $map[ $src ] ) ) {
		return (int) $map[ $src ];
	}
	$s    = mh_starter();
	$info = $s['images'][ $src ] ?? null;
	if ( ! $info ) {
		throw new Exception( 'Missing image in the import: ' . $src );
	}
	$file = MH_CMS_DIR . 'starter/' . $info['file'];
	$tmp  = wp_tempnam( basename( $file ) );
	copy( $file, $tmp );
	$id = media_handle_sideload(
		array(
			'name'     => basename( $file ),
			'tmp_name' => $tmp,
		),
		$parent,
		null,
		array( 'post_title' => $info['title'] ?? '' )
	);
	if ( is_wp_error( $id ) ) {
		@unlink( $tmp ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
		throw new Exception( 'Could not add ' . basename( $file ) . ': ' . $id->get_error_message() );
	}
	update_post_meta( $id, '_wp_attachment_image_alt', $info['alt'] ?? '' );
	$map[ $src ] = $id;
	update_option( 'mh_starter_images', $map, false );
	return (int) $id;
}

/** Swap the image placeholders in block markup for real attachment IDs and URLs. */
function mh_starter_content( $content, $parent ) {
	return preg_replace_callback(
		'/%%MH_IMG_(ID|URL):([^%]+)%%/',
		function ( $m ) use ( $parent ) {
			$id = mh_starter_image( $m[2], $parent );
			return 'ID' === $m[1] ? (string) $id : wp_get_attachment_url( $id );
		},
		$content
	);
}

/** Keep the dates the content had on the website. */
function mh_starter_dates( $id, $date, $modified ) {
	global $wpdb;
	$modified = $modified . ' 09:00:00';
	$wpdb->update( // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->posts,
		array(
			'post_modified'     => $modified,
			'post_modified_gmt' => get_gmt_from_date( $modified ),
		),
		array( 'ID' => $id )
	);
	clean_post_cache( $id );
}

function mh_starter_import_post( $i ) {
	$p      = mh_starter()['posts'][ $i ];
	$exists = get_page_by_path( $p['slug'], OBJECT, 'post' );
	if ( $exists && 'trash' !== $exists->post_status ) {
		return 'Skipped "' . $p['title'] . '" (already here).';
	}
	$cat = get_term_by( 'slug', $p['category']['slug'], 'category' );
	if ( ! $cat ) {
		$made = wp_insert_term( $p['category']['name'], 'category', array( 'slug' => $p['category']['slug'] ) );
		$cat  = is_wp_error( $made ) ? null : get_term( $made['term_id'], 'category' );
	}
	$date = $p['date'] . ' 09:00:00';
	$id   = wp_insert_post(
		wp_slash(
			array(
				'post_type'     => 'post',
				'post_status'   => 'publish',
				'post_title'    => $p['title'],
				'post_name'     => $p['slug'],
				'post_excerpt'  => $p['excerpt'],
				'post_content'  => '',
				'post_date'     => $date,
				'post_date_gmt' => get_gmt_from_date( $date ),
				'post_author'   => get_current_user_id(),
				'post_category' => $cat ? array( $cat->term_id ) : array(),
			)
		),
		true
	);
	if ( is_wp_error( $id ) ) {
		throw new Exception( 'Could not add "' . $p['title'] . '": ' . $id->get_error_message() );
	}
	$content = mh_starter_content( $p['content'], $id );
	wp_update_post( wp_slash( array( 'ID' => $id, 'post_content' => $content ) ) );
	if ( ! empty( $p['cover'] ) ) {
		set_post_thumbnail( $id, mh_starter_image( $p['cover'], $id ) );
	}
	update_field( 'field_mh_seo_title', $p['seoTitle'], $id );
	update_field( 'field_mh_seo_description', $p['description'], $id );
	mh_starter_dates( $id, $p['date'], $p['modified'] );
	return 'Imported "' . $p['title'] . '".';
}

function mh_starter_import_page( $i ) {
	$p      = mh_starter()['pages'][ $i ];
	$exists = get_page_by_path( $p['slug'], OBJECT, 'page' );
	// WordPress makes a draft "Privacy Policy" page when it is installed: replace that one.
	if ( $exists && 'publish' === $exists->post_status ) {
		return 'Skipped "' . $p['title'] . '" (already here).';
	}
	$data = array(
		'post_type'    => 'page',
		'post_status'  => 'publish',
		'post_title'   => $p['title'],
		'post_name'    => $p['slug'],
		'post_content' => mh_starter_content( $p['content'], 0 ),
		'post_author'  => get_current_user_id(),
	);
	if ( $exists ) {
		$data['ID'] = $exists->ID;
	}
	$id = $exists ? wp_update_post( wp_slash( $data ), true ) : wp_insert_post( wp_slash( $data ), true );
	if ( is_wp_error( $id ) ) {
		throw new Exception( 'Could not add "' . $p['title'] . '": ' . $id->get_error_message() );
	}
	update_field( 'field_mh_page_summary', $p['summary'], $id );
	update_field( 'field_mh_page_seo_description', $p['description'], $id );
	mh_starter_dates( $id, $p['modified'], $p['modified'] );
	return 'Imported the page "' . $p['title'] . '".';
}
