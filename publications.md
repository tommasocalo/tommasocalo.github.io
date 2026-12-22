---
layout: page
bg: true
title: Publications
permalink: publications/
redirect_from:
  - /projects/
  - /everything-else/
---

Research publications for fans of Machine Learning and Human-Computer Interaction.

{% assign papers = site.categories.papers | sort: 'path' | reverse %}
{% assign pubsByYear = papers | group_by: 'year' %}
{% comment %}
  Which papers are shown: those of one kind, those with the site's author as
  their first, or both (assets/js/pubs-page.js). Without scripts the whole
  list is there and these are not.
{% endcomment %}
{% assign firsts = 0 %}{% for pub in papers %}{% if pub.authors.first == "Tommaso Calò" %}{% assign firsts = firsts | plus: 1 %}{% endif %}{% endfor %}
{% assign kinds = "journal:Journal,conference:Conference,extended-abstract:Extended abstract,workshop:Workshop" | split: "," %}
<div class="pub-filters l-page" role="group" aria-label="Show">
	<button type="button" class="pub-filters__chip" data-kind="" aria-pressed="true">All <span>{{ papers | size }}</span></button>
	{% for entry in kinds %}{% assign kind = entry | split: ":" %}{% assign of_kind = papers | where: "type", kind[0] %}{% if of_kind.size > 0 %}
	<button type="button" class="pub-filters__chip" data-kind="{{ kind[0] }}" aria-pressed="false">{{ kind[1] }} <span>{{ of_kind | size }}</span></button>
	{% endif %}{% endfor %}
	<button type="button" class="pub-filters__chip pub-filters__chip--own" data-own aria-pressed="false">First author <span>{{ firsts }}</span></button>
	<span class="visually-hidden" role="status"></span>
</div>
{% assign row = 0 %}
<div class="pubs l-page">
{% for y in pubsByYear %}
<section class="pub-year" aria-labelledby="pubs-{{ y.name }}">
	<h2 class="pub-year__head" id="pubs-{{ y.name }}">{{ y.name }} <span class="pub-year__n">{{ y.items | size }} {% if y.items.size == 1 %}paper{% else %}papers{% endif %}</span></h2>
	<ol class="pub-list">
		{% for pub in y.items %}
		{% assign row = row | plus: 1 %}
		{% include pub-entry.html pub=pub row=row %}
		{% endfor %}
	</ol>
</section>
{% endfor %}

<section class="pub-year" aria-labelledby="pubs-theses">
	<h2 class="pub-year__head" id="pubs-theses">Theses</h2>
	<ol class="pub-list">
		<li class="pub" data-kind="thesis" data-own>
			<a class="pub__thumb" href="{{ site.baseurl }}/phd-thesis.pdf" tabindex="-1" aria-hidden="true"><img src="{{ site.baseurl }}/images/papers/thumbs/25-phd-thesis.webp" alt="" width="800" height="400" loading="lazy" decoding="sync"></a>
			<div class="pub__body">
				<div class="pub__main">
					<h3 class="pub__title"><a href="{{ site.baseurl }}/phd-thesis.pdf">From Human Representations to AI Realization<span class="pub__colon">: </span><span class="pub__rest">Algorithms and Tools for Creating and Refining Interactive Systems</span></a></h3>
					<p class="pub__venue">Politecnico di Torino, Turin, Italy</p>
				</div>
				<div class="pub__side">
					<p class="pub__meta"><span class="pub__where">Ph.D. dissertation</span> <span class="pub__dot" aria-hidden="true">&middot;</span> <span class="pub__kind">2025</span></p>
					<div class="cover-links"><span class="pub-misc"><a href="{{ site.baseurl }}/phd-thesis.pdf">{% include icon.html name="pdf" %} PDF</a></span></div>
				</div>
			</div>
		</li>
		<li class="pub" data-kind="thesis" data-own>
			<a class="pub__thumb" href="{{ site.baseurl }}/projects/finsum/" tabindex="-1" aria-hidden="true"><img src="{{ site.baseurl }}/images/papers/thumbs/21-msc-thesis.webp" alt="" width="800" height="400" loading="lazy" decoding="sync"></a>
			<div class="pub__body">
				<div class="pub__main">
					<h3 class="pub__title"><a href="{{ site.baseurl }}/projects/finsum/">Financial Time Series Summarization</a></h3>
					<p class="pub__venue">Politecnico di Torino, Turin, Italy</p>
				</div>
				<div class="pub__side">
					<p class="pub__meta"><span class="pub__where">Master thesis</span> <span class="pub__dot" aria-hidden="true">&middot;</span> <span class="pub__kind">2021</span></p>
					<div class="cover-links"><span class="pub-misc"><a href="{{ site.baseurl }}/papers/tommaso-calo-thesis.pdf">{% include icon.html name="pdf" %} PDF</a></span></div>
				</div>
			</div>
		</li>
	</ol>
</section>
</div>
