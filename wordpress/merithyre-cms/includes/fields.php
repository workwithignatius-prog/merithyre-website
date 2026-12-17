<?php
/**
 * Edit screens (Secure Custom Fields): Website, Pricing, Testimonials, and SEO fields on posts and pages.
 *
 * Values live in options named after each screen's post_id ("mh_website", "mh_pricing",
 * "mh_testimonials"); read them with get_field( 'name', 'mh_pricing' ).
 */

defined( 'ABSPATH' ) || exit;

const MH_WEBSITE      = 'mh_website';
const MH_PRICING      = 'mh_pricing';
const MH_TESTIMONIALS = 'mh_testimonials';

/** One field definition. Keys are stable ("field_mh_<prefix><name>") so saved values keep working. */
function mh_f( $name, $label, $type, $extra = array(), $prefix = '' ) {
	return array_merge(
		array(
			'key'   => 'field_mh_' . $prefix . $name,
			'name'  => $name,
			'label' => $label,
			'type'  => $type,
		),
		$extra
	);
}

function mh_tab( $label ) {
	return array(
		'key'       => 'field_mh_tab_' . sanitize_key( $label ),
		'label'     => $label,
		'type'      => 'tab',
		'placement' => 'top',
	);
}

const MH_ONE_PER_LINE = 'One per line.';

/** Fields of one self-serve plan (Starter, Growth, Scale). */
function mh_plan_fields( $id ) {
	$p = $id . '_';
	return array(
		mh_f( 'name', 'Plan name', 'text', array( 'required' => 1, 'wrapper' => array( 'width' => 34 ) ), $p ),
		mh_f( 'tag', 'Badge', 'text', array( 'instructions' => 'Optional, e.g. "Most popular".', 'wrapper' => array( 'width' => 33 ) ), $p ),
		mh_f( 'featured', 'Highlight this plan', 'true_false', array( 'ui' => 1, 'wrapper' => array( 'width' => 33 ) ), $p ),
		mh_f( 'blurb', 'Who it is for', 'text', array( 'required' => 1 ), $p ),
		mh_f( 'monthly', 'Price per month, billed monthly', 'number', array( 'required' => 1, 'prepend' => '$', 'min' => 0, 'wrapper' => array( 'width' => 34 ) ), $p ),
		mh_f( 'annual', 'Price per month, billed annually', 'number', array( 'required' => 1, 'prepend' => '$', 'min' => 0, 'wrapper' => array( 'width' => 33 ) ), $p ),
		mh_f( 'users', 'Users included', 'number', array( 'required' => 1, 'min' => 1, 'instructions' => 'The recruiter slider recommends the smallest plan that fits.', 'wrapper' => array( 'width' => 33 ) ), $p ),
		mh_f( 'features', 'Features', 'textarea', array( 'rows' => 8, 'instructions' => MH_ONE_PER_LINE, 'new_lines' => '' ), $p ),
	);
}

add_action(
	'acf/init',
	function () {
		if ( ! function_exists( 'acf_add_options_page' ) || ! function_exists( 'acf_add_local_field_group' ) ) {
			return;
		}

		$saved = 'Saved. The live website updates in about 3 to 5 minutes.';

		acf_add_options_page(
			array(
				'page_title'      => 'Website',
				'menu_title'      => 'Website',
				'menu_slug'       => 'mh-website',
				'capability'      => 'mh_edit_website',
				'icon_url'        => 'dashicons-admin-site-alt3',
				'position'        => 3,
				'redirect'        => false,
				'post_id'         => MH_WEBSITE,
				'autoload'        => false,
				'update_button'   => 'Save and publish',
				'updated_message' => $saved,
			)
		);
		acf_add_options_page(
			array(
				'page_title'      => 'Pricing',
				'menu_title'      => 'Pricing',
				'menu_slug'       => 'mh-pricing',
				'capability'      => 'mh_edit_pricing',
				'icon_url'        => 'dashicons-tag',
				'position'        => 4,
				'redirect'        => false,
				'post_id'         => MH_PRICING,
				'autoload'        => false,
				'update_button'   => 'Save and publish',
				'updated_message' => $saved,
			)
		);
		acf_add_options_page(
			array(
				'page_title'      => 'Testimonials',
				'menu_title'      => 'Testimonials',
				'menu_slug'       => 'mh-testimonials',
				'capability'      => 'mh_edit_testimonials',
				'icon_url'        => 'dashicons-format-quote',
				'position'        => 5,
				'redirect'        => false,
				'post_id'         => MH_TESTIMONIALS,
				'autoload'        => false,
				'update_button'   => 'Save and publish',
				'updated_message' => $saved,
			)
		);

		acf_add_local_field_group(
			array(
				'key'      => 'group_mh_website',
				'title'    => 'Website',
				'style'    => 'seamless',
				'location' => array( array( array( 'param' => 'options_page', 'operator' => '==', 'value' => 'mh-website' ) ) ),
				'fields'   => array(
					mh_tab( 'General' ),
					mh_f( 'description', 'Site description', 'textarea', array( 'rows' => 3, 'maxlength' => 160, 'new_lines' => '', 'instructions' => 'Shown in Google results and link previews for the home page. 160 characters max.' ) ),

					mh_tab( 'Contact details' ),
					mh_f( 'phone', 'Phone', 'text', array( 'required' => 1, 'placeholder' => '650-374-4160', 'wrapper' => array( 'width' => 50 ) ) ),
					mh_f( 'email', 'Email', 'email', array( 'required' => 1, 'wrapper' => array( 'width' => 50 ) ) ),
					mh_f( 'address', 'Office address', 'textarea', array( 'rows' => 3, 'new_lines' => '', 'instructions' => 'One line per row, e.g. street on the first line, then city, state and ZIP. With a street line, the contact page shows "Get directions".' ) ),
					mh_f( 'linkedin', 'LinkedIn', 'url', array( 'wrapper' => array( 'width' => 50 ) ) ),
					mh_f( 'x', 'X (Twitter)', 'url', array( 'wrapper' => array( 'width' => 50 ) ) ),
					mh_f( 'facebook', 'Facebook', 'url', array( 'wrapper' => array( 'width' => 50 ) ) ),
					mh_f( 'youtube', 'YouTube', 'url', array( 'wrapper' => array( 'width' => 50 ) ) ),

					mh_tab( 'Announcement bar' ),
					mh_f(
						'announcement',
						'Messages',
						'repeater',
						array(
							'instructions' => 'The scrolling strip at the very top of every page. Drag rows to reorder. Remove every row to hide the bar.',
							'layout'       => 'table',
							'button_label' => 'Add message',
							'sub_fields'   => array(
								mh_f( 'text', 'Message', 'text', array( 'required' => 1 ), 'announcement_' ),
								mh_f( 'link', 'Link (optional)', 'text', array( 'placeholder' => '/pricing/', 'instructions' => 'A page on the site like /pricing/, or a full https:// link.' ), 'announcement_' ),
							),
						)
					),

					mh_tab( 'Lead pop-up' ),
					mh_f( 'popup_enabled', 'Show the pop-up', 'true_false', array( 'ui' => 1, 'default_value' => 1 ) ),
					mh_f( 'popup_delay', 'Open after', 'number', array( 'min' => 1, 'append' => 'seconds', 'default_value' => 7, 'wrapper' => array( 'width' => 50 ), 'instructions' => 'Counted from the start of the visit.' ) ),
					mh_f( 'popup_reopen', 'Show again after closing', 'number', array( 'min' => 5, 'append' => 'seconds', 'default_value' => 15, 'wrapper' => array( 'width' => 50 ), 'instructions' => 'Until the visitor sends the form.' ) ),
					mh_f( 'popup_eyebrow', 'Small line above the title', 'text' ),
					mh_f( 'popup_title', 'Title', 'text', array( 'required' => 1 ) ),
					mh_f( 'popup_body', 'Text', 'textarea', array( 'rows' => 2, 'new_lines' => '' ) ),
					mh_f( 'popup_button', 'Button', 'text', array( 'required' => 1 ) ),
					mh_f( 'popup_perks', 'Ticks on the left side', 'textarea', array( 'rows' => 3, 'new_lines' => '', 'instructions' => MH_ONE_PER_LINE ) ),
					mh_f( 'popup_thanks', 'Thank-you message', 'textarea', array( 'rows' => 2, 'new_lines' => '' ) ),
				),
			)
		);

		$plan_groups = array();
		foreach ( array( 'starter' => 'Starter', 'growth' => 'Growth', 'scale' => 'Scale' ) as $id => $label ) {
			$plan_groups[] = mh_tab( $label );
			$plan_groups[] = mh_f( $id, $label . ' plan', 'group', array( 'layout' => 'block', 'sub_fields' => mh_plan_fields( $id ) ) );
		}

		acf_add_local_field_group(
			array(
				'key'      => 'group_mh_pricing',
				'title'    => 'Pricing',
				'style'    => 'seamless',
				'location' => array( array( array( 'param' => 'options_page', 'operator' => '==', 'value' => 'mh-pricing' ) ) ),
				'fields'   => array_merge(
					array(
						mh_tab( 'Free trial' ),
						mh_f( 'trial_credit', 'Free credit for new accounts', 'number', array( 'required' => 1, 'prepend' => '$', 'min' => 0 ) ),
						mh_f( 'trial_features', 'What the trial includes', 'textarea', array( 'rows' => 6, 'new_lines' => '', 'instructions' => MH_ONE_PER_LINE ) ),
					),
					$plan_groups,
					array(
						mh_tab( 'Enterprise' ),
						mh_f(
							'enterprise',
							'Enterprise plan',
							'group',
							array(
								'layout'     => 'block',
								'sub_fields' => array(
									mh_f( 'name', 'Plan name', 'text', array( 'required' => 1, 'wrapper' => array( 'width' => 50 ) ), 'enterprise_' ),
									mh_f( 'from', 'Starting price per month', 'number', array( 'required' => 1, 'prepend' => '$', 'wrapper' => array( 'width' => 50 ) ), 'enterprise_' ),
									mh_f( 'blurb', 'Who it is for', 'text', array( 'required' => 1 ), 'enterprise_' ),
									mh_f( 'features', 'Features', 'textarea', array( 'rows' => 8, 'new_lines' => '', 'instructions' => MH_ONE_PER_LINE ), 'enterprise_' ),
								),
							)
						),

						mh_tab( 'Add-ons' ),
						mh_f(
							'add_ons',
							'Add-ons',
							'repeater',
							array(
								'layout'       => 'table',
								'button_label' => 'Add add-on',
								'sub_fields'   => array(
									mh_f( 'name', 'Name', 'text', array( 'required' => 1 ), 'add_on_' ),
									mh_f( 'detail', 'What you get', 'text', array(), 'add_on_' ),
									mh_f( 'price', 'Price per month', 'number', array( 'required' => 1, 'prepend' => '$' ), 'add_on_' ),
								),
							)
						),

						mh_tab( 'FAQs' ),
						mh_f(
							'faqs',
							'Pricing FAQs',
							'repeater',
							array(
								'layout'       => 'block',
								'button_label' => 'Add question',
								'sub_fields'   => array(
									mh_f( 'question', 'Question', 'text', array( 'required' => 1 ), 'faq_' ),
									mh_f( 'answer', 'Answer', 'textarea', array( 'required' => 1, 'rows' => 3, 'new_lines' => '' ), 'faq_' ),
								),
							)
						),
					)
				),
			)
		);

		acf_add_local_field_group(
			array(
				'key'      => 'group_mh_testimonials',
				'title'    => 'Testimonials',
				'style'    => 'seamless',
				'location' => array( array( array( 'param' => 'options_page', 'operator' => '==', 'value' => 'mh-testimonials' ) ) ),
				'fields'   => array(
					mh_f(
						'testimonials',
						'Customer quotes',
						'repeater',
						array(
							'instructions' => 'Shown on the home page and other pages. Drag rows to reorder.',
							'layout'       => 'block',
							'button_label' => 'Add quote',
							'sub_fields'   => array(
								mh_f( 'quote', 'Quote', 'textarea', array( 'required' => 1, 'rows' => 3, 'new_lines' => '' ), 'testimonial_' ),
								mh_f( 'author', 'Person (job title)', 'text', array( 'required' => 1, 'wrapper' => array( 'width' => 50 ) ), 'testimonial_' ),
								mh_f( 'company', 'Company', 'text', array( 'wrapper' => array( 'width' => 50 ) ), 'testimonial_' ),
							),
						)
					),
				),
			)
		);

		acf_add_local_field_group(
			array(
				'key'      => 'group_mh_post_seo',
				'title'    => 'Search and sharing',
				'position' => 'normal',
				'location' => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'post' ) ) ),
				'fields'   => array(
					mh_f( 'seo_title', 'Title in Google', 'text', array( 'maxlength' => 60, 'instructions' => '60 characters max. Leave empty to use the post title.' ) ),
					mh_f( 'seo_description', 'Description in Google', 'textarea', array( 'rows' => 2, 'maxlength' => 160, 'new_lines' => '', 'instructions' => '160 characters max. Leave empty to use the excerpt.' ) ),
				),
			)
		);

		acf_add_local_field_group(
			array(
				'key'      => 'group_mh_page_fields',
				'title'    => 'Page details',
				'position' => 'normal',
				'location' => array( array( array( 'param' => 'post_type', 'operator' => '==', 'value' => 'page' ) ) ),
				'fields'   => array(
					mh_f( 'page_summary', 'Summary under the title', 'textarea', array( 'rows' => 2, 'new_lines' => '' ) ),
					mh_f( 'page_seo_description', 'Description in Google', 'textarea', array( 'rows' => 2, 'maxlength' => 160, 'new_lines' => '' ) ),
				),
			)
		);
	}
);

/**
 * First run: copy the live site's content (defaults.json, made from the website repo) into the
 * Website, Pricing and Testimonials screens, so the team starts from what is on the site today.
 */
add_action(
	'acf/init',
	function () {
		if ( ! get_option( 'mh_cms_needs_defaults' ) || get_option( 'mh_cms_defaults_done' ) ) {
			return;
		}
		$file = MH_CMS_DIR . 'defaults.json';
		if ( ! is_readable( $file ) ) {
			return;
		}
		$d = json_decode( (string) file_get_contents( $file ), true );
		if ( ! is_array( $d ) ) {
			return;
		}
		mh_cms_apply_defaults( $d );
		update_option( 'mh_cms_defaults_done', 1, false );
		delete_option( 'mh_cms_needs_defaults' );
	},
	20
);

function mh_cms_apply_defaults( array $d ) {
	$lines = function ( $list ) {
		return implode( "\n", (array) $list );
	};
	$s = $d['settings'];
	$w = MH_WEBSITE;
	update_field( 'field_mh_description', $s['description'], $w );
	update_field( 'field_mh_phone', $s['contact']['phone'], $w );
	update_field( 'field_mh_email', $s['contact']['email'], $w );
	update_field( 'field_mh_address', $lines( $s['contact']['address'] ), $w );
	foreach ( array( 'linkedin', 'x', 'facebook', 'youtube' ) as $k ) {
		update_field( 'field_mh_' . $k, $s['socials'][ $k ], $w );
	}
	$rows = array();
	foreach ( $s['announcement'] as $a ) {
		$rows[] = array( 'text' => $a['text'], 'link' => $a['href'] );
	}
	update_field( 'field_mh_announcement', $rows, $w );
	$lp = $s['leadPopup'];
	update_field( 'field_mh_popup_enabled', $lp['enabled'] ? 1 : 0, $w );
	update_field( 'field_mh_popup_delay', $lp['delaySeconds'], $w );
	update_field( 'field_mh_popup_reopen', $lp['reopenSeconds'], $w );
	update_field( 'field_mh_popup_eyebrow', $lp['eyebrow'], $w );
	update_field( 'field_mh_popup_title', $lp['title'], $w );
	update_field( 'field_mh_popup_body', $lp['body'], $w );
	update_field( 'field_mh_popup_button', $lp['button'], $w );
	update_field( 'field_mh_popup_perks', $lines( $lp['perks'] ), $w );
	update_field( 'field_mh_popup_thanks', $lp['thanks'], $w );

	$p  = $d['pricing'];
	$pr = MH_PRICING;
	update_field( 'field_mh_trial_credit', $p['trialCredit'], $pr );
	update_field( 'field_mh_trial_features', $lines( $p['trialFeatures'] ), $pr );
	foreach ( $p['plans'] as $plan ) {
		update_field(
			'field_mh_' . $plan['id'],
			array(
				'name'     => $plan['name'],
				'tag'      => $plan['tag'],
				'featured' => $plan['featured'] ? 1 : 0,
				'blurb'    => $plan['blurb'],
				'monthly'  => $plan['monthly'],
				'annual'   => $plan['annual'],
				'users'    => $plan['users'],
				'features' => $lines( $plan['features'] ),
			),
			$pr
		);
	}
	$e = $p['enterprise'];
	update_field(
		'field_mh_enterprise',
		array(
			'name'     => $e['name'],
			'from'     => $e['from'],
			'blurb'    => $e['blurb'],
			'features' => $lines( $e['features'] ),
		),
		$pr
	);
	update_field( 'field_mh_add_ons', $p['addOns'], $pr );
	$faqs = array();
	foreach ( $p['faqs'] as $f ) {
		$faqs[] = array( 'question' => $f['q'], 'answer' => $f['a'] );
	}
	update_field( 'field_mh_faqs', $faqs, $pr );

	update_field( 'field_mh_testimonials', $d['testimonials'], MH_TESTIMONIALS );
}
