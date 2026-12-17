<?php
/**
 * Publishing: when published content changes, ask GitHub to run the website's Deploy workflow.
 *
 * Settings > Website publishing holds the GitHub repository and a fine-grained access token
 * (permission: Actions read and write, on that one repository). They can also be set in
 * wp-config.php with MH_GITHUB_REPO, MH_GITHUB_TOKEN, MH_GITHUB_WORKFLOW and MH_GITHUB_BRANCH.
 *
 * Several changes in one request (a bulk edit, the starter import) send one request to GitHub,
 * and GitHub keeps only the newest of overlapping runs, so quick edits in a row are cheap.
 */

defined( 'ABSPATH' ) || exit;

function mh_publish_config() {
	$opt = (array) get_option( 'mh_publish', array() );
	return array(
		'repo'     => defined( 'MH_GITHUB_REPO' ) ? MH_GITHUB_REPO : ( $opt['repo'] ?? '' ),
		'token'    => defined( 'MH_GITHUB_TOKEN' ) ? MH_GITHUB_TOKEN : ( $opt['token'] ?? '' ),
		'workflow' => defined( 'MH_GITHUB_WORKFLOW' ) ? MH_GITHUB_WORKFLOW : ( ( $opt['workflow'] ?? '' ) ?: 'deploy.yml' ),
		'branch'   => defined( 'MH_GITHUB_BRANCH' ) ? MH_GITHUB_BRANCH : ( ( $opt['branch'] ?? '' ) ?: 'main' ),
	);
}

function mh_publish_ready() {
	$c = mh_publish_config();
	return '' !== $c['repo'] && '' !== $c['token'];
}

/** Remember that the site needs rebuilding; the request to GitHub goes out once, at the end. */
function mh_publish_mark( $reason ) {
	if ( wp_installing() || ( defined( 'MH_CMS_IMPORTING' ) && MH_CMS_IMPORTING ) ) {
		return;
	}
	$GLOBALS['mh_publish_reasons'][] = $reason;
}

add_action(
	'shutdown',
	function () {
		if ( empty( $GLOBALS['mh_publish_reasons'] ) ) {
			return;
		}
		$reasons = array_unique( $GLOBALS['mh_publish_reasons'] );
		$GLOBALS['mh_publish_reasons'] = array();
		mh_publish_dispatch( implode( ', ', array_slice( $reasons, 0, 3 ) ) );
	},
	1
);

/** Ask GitHub to run the Deploy workflow. Returns true when GitHub accepted the request. */
function mh_publish_dispatch( $reason ) {
	$c    = mh_publish_config();
	$user = wp_get_current_user();
	$who  = $user && $user->exists() ? $user->display_name : 'WordPress';
	if ( ! mh_publish_ready() ) {
		mh_publish_log( false, 'Publishing is not set up yet (Settings > Website publishing).', $reason, $who );
		return false;
	}
	$url      = sprintf( 'https://api.github.com/repos/%s/actions/workflows/%s/dispatches', $c['repo'], rawurlencode( $c['workflow'] ) );
	$response = wp_remote_post(
		$url,
		array(
			'timeout' => 10,
			'headers' => array(
				'Accept'               => 'application/vnd.github+json',
				'Authorization'        => 'Bearer ' . $c['token'],
				'X-GitHub-Api-Version' => '2022-11-28',
				'User-Agent'           => 'merithyre-cms',
				'Content-Type'         => 'application/json',
			),
			'body'    => wp_json_encode(
				array(
					'ref'    => $c['branch'],
					'inputs' => array( 'reason' => substr( $who . ': ' . $reason, 0, 200 ) ),
				)
			),
		)
	);
	if ( is_wp_error( $response ) ) {
		mh_publish_log( false, $response->get_error_message(), $reason, $who );
		return false;
	}
	$code = (int) wp_remote_retrieve_response_code( $response );
	if ( 204 === $code ) {
		mh_publish_log( true, 'GitHub started the update.', $reason, $who );
		return true;
	}
	$body = json_decode( (string) wp_remote_retrieve_body( $response ), true );
	$msg  = is_array( $body ) && ! empty( $body['message'] ) ? $body['message'] : 'HTTP ' . $code;
	mh_publish_log( false, 'GitHub refused the request: ' . $msg, $reason, $who );
	return false;
}

function mh_publish_log( $ok, $message, $reason, $who ) {
	update_option(
		'mh_publish_last',
		array(
			'ok'      => (bool) $ok,
			'message' => $message,
			'reason'  => $reason,
			'who'     => $who,
			'time'    => time(),
		),
		false
	);
}

function mh_publish_actions_url() {
	$c = mh_publish_config();
	return $c['repo'] ? 'https://github.com/' . $c['repo'] . '/actions' : '';
}

/* ---- What triggers a rebuild -------------------------------------------------------------- */

add_action(
	'transition_post_status',
	function ( $new, $old, $post ) {
		if ( ! in_array( $post->post_type, array( 'post', 'page' ), true ) || wp_is_post_revision( $post ) || wp_is_post_autosave( $post ) ) {
			return;
		}
		// Published, updated while published, unpublished or trashed. Drafts do not touch the site.
		if ( 'publish' === $new || 'publish' === $old ) {
			$title = $post->post_title ? '"' . wp_strip_all_tags( $post->post_title ) . '"' : $post->post_type;
			mh_publish_mark( ( 'publish' === $new ? 'updated ' : 'unpublished ' ) . $title );
		}
	},
	10,
	3
);

add_action(
	'acf/save_post',
	function ( $post_id ) {
		$screens = array(
			MH_WEBSITE      => 'Website settings',
			MH_PRICING      => 'Pricing',
			MH_TESTIMONIALS => 'Testimonials',
		);
		if ( is_string( $post_id ) && isset( $screens[ $post_id ] ) ) {
			mh_publish_mark( 'updated ' . $screens[ $post_id ] );
		}
	},
	20
);

// Category names and image alt text appear on the site too.
add_action(
	'edited_category',
	function () {
		mh_publish_mark( 'updated a category' );
	}
);
add_action(
	'attachment_updated',
	function ( $id ) {
		if ( get_posts( array( 'post_type' => array( 'post', 'page' ), 'post_status' => 'publish', 'meta_key' => '_thumbnail_id', 'meta_value' => $id, 'fields' => 'ids', 'posts_per_page' => 1 ) ) ) {
			mh_publish_mark( 'updated an image' );
		}
	}
);

/* ---- "Publish website now" ---------------------------------------------------------------- */

add_action(
	'admin_bar_menu',
	function ( WP_Admin_Bar $bar ) {
		if ( ! current_user_can( 'mh_publish_site' ) ) {
			return;
		}
		$bar->add_node(
			array(
				'id'    => 'mh-publish',
				'title' => '<span class="ab-icon dashicons dashicons-update" style="top:2px"></span>Publish website now',
				'href'  => wp_nonce_url( admin_url( 'admin-post.php?action=mh_publish_now' ), 'mh_publish_now' ),
				'meta'  => array( 'title' => 'Rebuild the website with the latest published content' ),
			)
		);
		$bar->add_node(
			array(
				'id'     => 'mh-view-site',
				'parent' => 'site-name',
				'title'  => 'Visit the website',
				'href'   => mh_site_url() . '/',
			)
		);
	},
	90
);

add_action(
	'admin_post_mh_publish_now',
	function () {
		if ( ! current_user_can( 'mh_publish_site' ) ) {
			wp_die( 'Sorry, you are not allowed to publish the website.', 403 );
		}
		check_admin_referer( 'mh_publish_now' );
		$ok   = mh_publish_dispatch( 'Publish website now' );
		$back = wp_get_referer() ? wp_get_referer() : admin_url();
		wp_safe_redirect( add_query_arg( 'mh_published', $ok ? '1' : '0', $back ) );
		exit;
	}
);

/* ---- Notices ------------------------------------------------------------------------------- */

add_action(
	'admin_notices',
	function () {
		if ( isset( $_GET['mh_published'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			$last = (array) get_option( 'mh_publish_last', array() );
			if ( '1' === $_GET['mh_published'] ) { // phpcs:ignore WordPress.Security.NonceVerification
				echo '<div class="notice notice-success is-dismissible"><p><strong>Publishing started.</strong> The website updates in about 3 to 5 minutes.</p></div>';
			} else {
				echo '<div class="notice notice-error is-dismissible"><p><strong>The website was not updated.</strong> ' . esc_html( $last['message'] ?? '' ) . '</p></div>';
			}
		}
		if ( current_user_can( 'manage_options' ) && ! mh_publish_ready() ) {
			$screen = get_current_screen();
			if ( $screen && 'settings_page_mh-publishing' !== $screen->id ) {
				printf(
					'<div class="notice notice-warning"><p><strong>MeritHyre:</strong> changes are saved here but not sent to the website yet. <a href="%s">Set up website publishing</a>.</p></div>',
					esc_url( admin_url( 'options-general.php?page=mh-publishing' ) )
				);
			}
		}
	}
);

/* ---- Settings > Website publishing ---------------------------------------------------------- */

add_action(
	'admin_menu',
	function () {
		add_options_page( 'Website publishing', 'Website publishing', 'manage_options', 'mh-publishing', 'mh_publish_settings_page' );
	}
);

add_action(
	'admin_post_mh_publish_settings',
	function () {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Sorry, you are not allowed to change these settings.', 403 );
		}
		check_admin_referer( 'mh_publish_settings' );
		$old   = (array) get_option( 'mh_publish', array() );
		$repo  = trim( sanitize_text_field( wp_unslash( $_POST['repo'] ?? '' ) ) );
		$repo  = preg_replace( '#^https?://github\.com/#', '', rtrim( $repo, '/' ) );
		$token = trim( sanitize_text_field( wp_unslash( $_POST['token'] ?? '' ) ) );
		$new   = array(
			'repo'     => preg_match( '#^[\w.-]+/[\w.-]+$#', $repo ) ? $repo : '',
			'token'    => '' !== $token ? $token : ( $old['token'] ?? '' ),
			'workflow' => sanitize_file_name( wp_unslash( $_POST['workflow'] ?? '' ) ) ?: 'deploy.yml',
			'branch'   => sanitize_text_field( wp_unslash( $_POST['branch'] ?? '' ) ) ?: 'main',
			'site_url' => untrailingslashit( esc_url_raw( trim( wp_unslash( $_POST['site_url'] ?? '' ) ), array( 'https', 'http' ) ) ),
		);
		if ( ! empty( $_POST['clear_token'] ) ) {
			$new['token'] = '';
		}
		update_option( 'mh_publish', $new, false );
		$query = array( 'page' => 'mh-publishing', 'saved' => 1 );
		if ( ! empty( $_POST['test'] ) ) {
			$query['mh_published'] = mh_publish_dispatch( 'Test from Settings' ) ? '1' : '0';
		}
		wp_safe_redirect( add_query_arg( $query, admin_url( 'options-general.php' ) ) );
		exit;
	}
);

function mh_publish_settings_page() {
	$c     = mh_publish_config();
	$last  = (array) get_option( 'mh_publish_last', array() );
	$fixed = defined( 'MH_GITHUB_REPO' ) || defined( 'MH_GITHUB_TOKEN' );
	?>
	<div class="wrap">
		<h1>Website publishing</h1>
		<p style="max-width:720px">When someone publishes or updates a post, a page, or the Website, Pricing or Testimonials screens, WordPress asks GitHub to rebuild the website. It updates about 3 to 5 minutes later.</p>
		<?php if ( isset( $_GET['saved'] ) && ! isset( $_GET['mh_published'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification ?>
			<div class="notice notice-success is-dismissible"><p>Settings saved.</p></div>
		<?php endif; ?>
		<?php if ( $fixed ) : ?>
			<div class="notice notice-info"><p>Some of these settings are fixed in wp-config.php and override this page.</p></div>
		<?php endif; ?>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="mh_publish_settings">
			<?php wp_nonce_field( 'mh_publish_settings' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="mh-repo">GitHub repository</label></th>
					<td><input id="mh-repo" name="repo" type="text" class="regular-text" placeholder="your-company/merithyre-website" value="<?php echo esc_attr( $c['repo'] ); ?>">
					<p class="description">The repository that holds the website code, as owner/name.</p></td>
				</tr>
				<tr>
					<th scope="row"><label for="mh-token">GitHub access token</label></th>
					<td><input id="mh-token" name="token" type="password" class="regular-text" autocomplete="new-password" placeholder="<?php echo $c['token'] ? esc_attr__( 'Saved. Leave empty to keep it.', 'merithyre-cms' ) : 'github_pat_...'; ?>">
					<?php if ( $c['token'] ) : ?>
						<label style="margin-left:8px"><input type="checkbox" name="clear_token" value="1"> Remove saved token</label>
					<?php endif; ?>
					<p class="description">A fine-grained personal access token with access to only this repository and the permission <strong>Actions: Read and write</strong>. See docs/CMS.md in the repository.</p></td>
				</tr>
				<tr>
					<th scope="row"><label for="mh-site-url">Website address</label></th>
					<td><input id="mh-site-url" name="site_url" type="url" class="regular-text" placeholder="https://merithyre.ai" value="<?php echo esc_attr( mh_site_url() ); ?>"<?php disabled( defined( 'MH_SITE_URL' ) ); ?>>
					<p class="description">Where the website is published. "View" links and visitors to this WordPress go there. While testing on the GitHub Pages preview, enter that address.</p></td>
				</tr>
				<tr>
					<th scope="row"><label for="mh-workflow">Workflow file</label></th>
					<td><input id="mh-workflow" name="workflow" type="text" class="regular-text" value="<?php echo esc_attr( $c['workflow'] ); ?>"></td>
				</tr>
				<tr>
					<th scope="row"><label for="mh-branch">Branch</label></th>
					<td><input id="mh-branch" name="branch" type="text" class="regular-text" value="<?php echo esc_attr( $c['branch'] ); ?>"></td>
				</tr>
			</table>
			<p class="submit">
				<button type="submit" class="button button-primary">Save settings</button>
				<button type="submit" name="test" value="1" class="button">Save and publish the website now</button>
			</p>
		</form>
		<?php if ( $last ) : ?>
			<h2>Last update</h2>
			<p>
				<?php echo $last['ok'] ? '&#10003; ' : '&#10007; '; ?>
				<?php echo esc_html( $last['message'] ?? '' ); ?>
				<br><span class="description"><?php echo esc_html( sprintf( '%s, %s ago (%s)', $last['who'] ?? '', human_time_diff( (int) ( $last['time'] ?? time() ) ), $last['reason'] ?? '' ) ); ?></span>
			</p>
		<?php endif; ?>
		<?php if ( mh_publish_actions_url() ) : ?>
			<p><a href="<?php echo esc_url( mh_publish_actions_url() ); ?>" target="_blank" rel="noopener">See every update on GitHub</a></p>
		<?php endif; ?>
	</div>
	<?php
}
