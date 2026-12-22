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

{% assign pubsByYear = site.categories.papers | sort: 'path' | reverse | group_by: 'year' %}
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
		<li class="pub">
			<div class="pub__thumb" aria-hidden="true"></div>
			<div class="pub__body">
				<p class="pub__meta">Ph.D. dissertation <span aria-hidden="true">&middot;</span> 2025</p>
				<h3 class="pub__title"><a href="{{ site.baseurl }}/phd-thesis.pdf">From Human Representations to AI Realization: Algorithms and Tools for Creating and Refining Interactive Systems</a></h3>
				<p class="pub__venue">Politecnico di Torino, Turin, Italy</p>
				<div class="cover-links"><span class="pub-misc"><a href="{{ site.baseurl }}/phd-thesis.pdf">{% include icon.html name="pdf" %} PDF</a></span></div>
			</div>
		</li>
		<li class="pub">
			<div class="pub__thumb" aria-hidden="true"></div>
			<div class="pub__body">
				<p class="pub__meta">Master thesis <span aria-hidden="true">&middot;</span> 2021</p>
				<h3 class="pub__title"><a href="{{ site.baseurl }}/projects/finsum/">Financial Time Series Summarization</a></h3>
				<p class="pub__venue">Politecnico di Torino, Turin, Italy</p>
				<div class="cover-links"><span class="pub-misc"><a href="{{ site.baseurl }}/papers/tommaso-calo-thesis.pdf">{% include icon.html name="pdf" %} PDF</a></span></div>
			</div>
		</li>
	</ol>
</section>
</div>
