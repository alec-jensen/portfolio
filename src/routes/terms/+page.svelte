<script lang="ts">
	import Panel from '$lib/components/Panel.svelte';
	import Policy from '$lib/components/Policy.svelte';
</script>

<svelte:head>
	<title>Terms of Service · Alec Jensen</title>
	<meta name="description" content="Terms of Service for Alec Jensen Development" />
</svelte:head>

<Policy mark="§" shape="arch" tone="lemon">
	<div class="top">
		<h1>Alec Jensen Development Terms of Service</h1>
	</div>

	<!-- Section 1: Scope and Agreement -->
	<Panel tone="red" id="agreement-to-terms"
		><div class="clause">
			<h2>Agreement to Terms</h2>
			<div>
				<p>
					By accessing or using any of the websites, domains, services, applications, APIs, or
					networks operated by Alec J. (collectively, the "Services"), you agree to be bound by
					these Terms of Service. The Services include, but are not limited to, those accessible via
					the domains <em>alecj.com</em>, <em>alecj.tk</em>, <em>3ln.me</em>, and
					<em>jensenphoto.net</em>. If you do not agree to these Terms, you must not access or use
					the Services.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 2: User Accounts (Added, assuming potential user-facing tools) -->
	<Panel tone="sky" id="user-accounts-and-registration"
		><div class="clause">
			<h2>User Accounts and Registration</h2>
			<div>
				<p>
					Some features of the Services may require you to create an account. You are solely
					responsible for maintaining the confidentiality of your account credentials and for all
					activities that occur under your account. You agree to provide accurate, complete, and
					current information when creating an account and to update it as necessary.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 2a: Age and Eligibility (Added) -->
	<Panel tone="dark" id="age-and-eligibility"
		><div class="clause">
			<h2>Age and Eligibility</h2>
			<div>
				<p>
					You may use the Services only if you are at least 13 years old (or older where required by
					local law) and have the legal capacity to enter into these Terms. If you are using the
					Services on behalf of an entity, you represent that you are authorized to bind that entity
					to these Terms.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 3: Acceptable Use (Expanded) -->
	<Panel tone="lemon" id="acceptable-use-and-prohibited-conduct"
		><div class="clause">
			<h2>Acceptable Use and Prohibited Conduct</h2>
			<div>
				<ul>
					<li>
						Use the Services only for lawful purposes, in good faith, and in a way that does not
						infringe on the rights of, restrict, or inhibit anyone else's use and enjoyment of the
						Services.
					</li>
					<li>
						You agree to adhere to the rules and guidelines outlined in the separate <a
							href="/security">Security Policy</a
						> regarding vulnerability reporting and authorized testing.
					</li>
					<li>
						<em>Prohibited Conduct</em> includes, but is not limited to:
						<ul>
							<li>
								Attempting to disrupt, compromise the integrity of, or gain unauthorized access to
								any part of the Services, networks, or connected systems. This includes, but is not
								limited to, Denial-of-Service (DoS) attacks or exploiting system vulnerabilities
								outside of authorized testing guidelines.
							</li>
							<li>
								Accessing, collecting, or disclosing other users' private data or account
								information, or performing any action that results in the destruction or
								modification of data not belonging to you.
							</li>
							<li>
								Engaging in social engineering, phishing, or similar attempts to manipulate or
								deceive other users or Alec J. personnel.
							</li>
							<li>
								Using automated systems (e.g., bots, scripts) to extract data from the Services
								(scraping), overload the systems, or violate established rate limits without
								explicit permission.
							</li>
							<li>
								Distributing unsolicited bulk email ("spam"), malware, viruses, or any other
								destructive code.
							</li>
							<li>
								Impersonating any person or entity, or falsely stating or otherwise misrepresenting
								your affiliation with a person or entity.
							</li>
							<li>
								Uploading, distributing, or transmitting any content that is illegal, harmful,
								threatening, abusive, harassing, defamatory, or invasive of another's privacy.
							</li>
						</ul>
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Section 4: Content & Ownership (Slightly clarified) -->
	<Panel tone="wine" id="content-and-ownership"
		><div class="clause">
			<h2>Content and Ownership</h2>
			<div>
				<ul>
					<li>
						<em>Your Content:</em> You retain all rights to the content you submit, post, or display on
						or through the Services. By submitting content, you grant me a worldwide, non-exclusive, royalty-free,
						transferable license to use, reproduce, modify, adapt, publish, and distribute, and display
						such content solely for the purpose of operating and providing the Services.
					</li>
					<li>
						<em>Site Content:</em> All other content provided by the Services, including code, design,
						text, graphics, logos, and assets, is the property of Alec J. or licensed to me, and is protected
						by copyright and intellectual property laws. You may not reuse or reproduce this content without
						explicit written permission, unless otherwise stated.
					</li>
				</ul>
			</div>
		</div></Panel
	>

	<!-- Section 4a: Feedback and Suggestions (Added) -->
	<Panel tone="amber" id="feedback-and-suggestions"
		><div class="clause">
			<h2>Feedback and Suggestions</h2>
			<div>
				<p>
					If you choose to provide feedback, ideas, or suggestions, you grant me a perpetual,
					irrevocable, worldwide, royalty-free license to use, copy, modify, and create derivative
					works from your feedback for any purpose, without obligation to you.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 5: Termination (Added) -->
	<Panel tone="red" id="termination"
		><div class="clause">
			<h2>Termination</h2>
			<div>
				<p>
					I reserve the right to suspend or terminate your access to all or part of the Services at
					any time, without notice and for any reason, including, without limitation, a breach of
					these Terms. Upon termination, your right to use the Services will immediately cease.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 5a: Third-Party Services and Links (Added) -->
	<Panel tone="sky" id="third-party-services-and-links"
		><div class="clause">
			<h2>Third-Party Services and Links</h2>
			<div>
				<p>
					The Services may contain links to, or integrations with, third-party websites, services,
					or content. I do not control and am not responsible for third-party sites or services.
					Your use of any third-party offering is subject to that third party’s terms and policies.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 6: Service Availability; No SLA (Added) -->
	<Panel tone="dark" id="service-availability-no-sla"
		><div class="clause">
			<h2>Service Availability; No SLA</h2>
			<div>
				<p>
					The Services are offered free of charge and on an “as available” basis. No service level
					agreement (SLA), uptime guarantee, or support commitment is provided. Availability may be
					suspended, limited, or discontinued at any time, including for maintenance, updates, or
					events outside my reasonable control (for example, network or provider outages).
				</p>
				<p>
					While I aim to maintain reasonable availability and minimize downtime, I do not promise
					uninterrupted service. I am not liable for any inability to access or use the Services, or
					for any loss or damage arising from downtime, service interruptions, or performance
					degradation. No credits, refunds, or other compensation are owed for outages or service
					degradation.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 7: Disclaimers & Liability (Indemnification Added) -->
	<Panel tone="lemon" id="disclaimers-indemnification-and-limitation-of-liability"
		><div class="clause">
			<h2>Disclaimers, Indemnification, and Limitation of Liability</h2>
			<div>
				<p>
					The Services are provided "as is" and "as available," without warranties of any kind,
					either express or implied. I do not warrant that the Services will be uninterrupted,
					error-free, or secure.
				</p>
				<p>
					<em>Indemnification:</em> You agree to indemnify, defend, and hold harmless Alec J. from and
					against any and all claims, liabilities, damages, losses, and expenses, including reasonable
					attorneys’ fees, arising from or in any way connected with your access to or use of the Services
					or your violation of these Terms.
				</p>
				<p>
					<em>Limitation of Liability:</em> To the maximum extent permitted by applicable law, I shall
					not be liable for any indirect, incidental, special, consequential, or punitive damages, including
					loss of profits, data, or goodwill, resulting from your use of or inability to use the Services.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 8: Governing Law (Added) -->
	<Panel tone="wine" id="governing-law"
		><div class="clause">
			<h2>Governing Law</h2>
			<div>
				<p>
					These Terms shall be governed and construed in accordance with the laws of the United
					States, without regard to its conflict of law provisions.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 8a: Venue and Jurisdiction (Added) -->
	<Panel tone="amber" id="venue-and-jurisdiction"
		><div class="clause">
			<h2>Venue and Jurisdiction</h2>
			<div>
				<p>
					You agree that the courts located in the United States shall have exclusive jurisdiction
					and venue over any dispute or claim arising out of or relating to these Terms or the
					Services, and you waive any objection to jurisdiction or venue in such courts. Nothing in
					this section limits my ability to seek injunctive or equitable relief in any jurisdiction.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 8b: Export Controls and Sanctions (Added) -->
	<Panel tone="red" id="export-controls-and-sanctions"
		><div class="clause">
			<h2>Export Controls and Sanctions</h2>
			<div>
				<p>
					You agree to comply with all applicable export control and sanctions laws and regulations.
					You may not use or access the Services if you are located in, or are a resident or
					national of, a country or region embargoed by applicable authorities, or if you are on any
					restricted party list.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 9: Changes -->
	<Panel tone="sky" id="changes-to-terms"
		><div class="clause">
			<h2>Changes to Terms</h2>
			<div>
				<p>
					I reserve the right to modify or replace these Terms at any time. Material changes will be
					prominently reflected on this page. Your continued use of the Services after any changes
					take effect constitutes acceptance of the updated Terms.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 10: Contact -->
	<Panel tone="dark" id="contact-information"
		><div class="clause">
			<h2>Contact Information</h2>
			<div>
				<p>
					Questions about these Terms of Service should be directed through the <a href="/contact"
						>Contact me</a
					> page or via a provided email address.
				</p>
			</div>
		</div></Panel
	>

	<!-- Section 11: General (Severability, Waiver, Entire Agreement) -->
	<Panel tone="lemon" id="general"
		><div class="clause">
			<h2>General</h2>
			<div>
				<p>
					Severability: If any provision of these Terms is held to be invalid or unenforceable, the
					remaining provisions will remain in full force and effect.
				</p>
				<p>
					No Waiver: My failure to enforce any right or provision of these Terms will not be
					considered a waiver of those rights.
				</p>
				<p>
					Entire Agreement: These Terms constitute the entire agreement between you and me regarding
					the Services and supersede and replace any prior agreements we might have had regarding
					the Services.
				</p>

				<p class="updated">Last updated: October 20, 2025</p>
			</div>
		</div></Panel
	>
</Policy>
