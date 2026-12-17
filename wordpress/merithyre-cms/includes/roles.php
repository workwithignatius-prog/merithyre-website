<?php
/**
 * Roles.
 *
 * - Administrator (super admin): everything, including creating and removing users.
 * - Marketing: everything an Editor can do (write, edit and publish any post or page), plus the
 *   Website, Pricing and Testimonials screens and the "Publish website now" button.
 * - Sales: writes and edits their own blog drafts and submits them for review (Marketing or an
 *   Administrator publishes them), and edits the Pricing and Testimonials screens.
 *
 * Only Administrators can add users (Users > Add New) and pick their role.
 */

defined( 'ABSPATH' ) || exit;

/** Capabilities this plugin adds. */
function mh_cms_caps() {
	return array( 'mh_edit_website', 'mh_edit_pricing', 'mh_edit_testimonials', 'mh_publish_site' );
}

function mh_cms_install_roles() {
	$editor      = get_role( 'editor' );
	$editor_caps = $editor ? $editor->capabilities : array( 'read' => true );

	remove_role( 'mh_marketing' );
	add_role(
		'mh_marketing',
		'Marketing',
		array_merge(
			$editor_caps,
			array(
				'mh_edit_website'      => true,
				'mh_edit_pricing'      => true,
				'mh_edit_testimonials' => true,
				'mh_publish_site'      => true,
			)
		)
	);

	remove_role( 'mh_sales' );
	add_role(
		'mh_sales',
		'Sales',
		array(
			'read'                 => true,
			'edit_posts'           => true,
			'delete_posts'         => true,
			'upload_files'         => true,
			'mh_edit_pricing'      => true,
			'mh_edit_testimonials' => true,
		)
	);

	$admin = get_role( 'administrator' );
	if ( $admin ) {
		foreach ( mh_cms_caps() as $cap ) {
			$admin->add_cap( $cap );
		}
	}
	update_option( 'mh_cms_roles_version', MH_CMS_VERSION, false );
}

// Re-create the roles after a plugin update changes them.
add_action(
	'init',
	function () {
		if ( get_option( 'mh_cms_roles_version' ) !== MH_CMS_VERSION ) {
			mh_cms_install_roles();
		}
	}
);

// Show the two team roles first in the role picker.
add_filter(
	'editable_roles',
	function ( $roles ) {
		$first = array();
		foreach ( array( 'administrator', 'mh_marketing', 'mh_sales' ) as $slug ) {
			if ( isset( $roles[ $slug ] ) ) {
				$first[ $slug ] = $roles[ $slug ];
				unset( $roles[ $slug ] );
			}
		}
		return $first + $roles;
	}
);
