---
layout: home
title: Home
---
<div id="intro-wrapper" class="l-text">
<div id="intro-title-wrapper">
   <div id="intro-image-wrapper">
      {% comment %} The picture the bar has too: one file for both, and there at once on the way home. {% endcomment %}
      <img id="intro-image" src="{{ site.baseurl }}/images/people/tommaso-calo.jpg" alt="Portrait of Tommaso Calò" width="256" height="256" decoding="sync">
   </div>
   <div id="intro-title-text-wrapper">
      <h1 id="intro-title">Hi, I'm Tommaso</h1>
      <div id="intro-subtitle">I'm an AI/ML Resident at Apple</div>
   </div>
   <div id="intro-title-socials">
      {% for link in site.data.social-links %}
      {% if link.on-homepage == true %}
      {% include social-link.html link=link %}
      {% endif %}
      {% endfor %}
   </div>
</div>
<p id="intro-statement">I work on how people interact with AI systems.</p>
<nav id="everything-else" class="l-middle" aria-label="Main">
   {% include nav-links.html %}
</nav>
<div class="intro-bio">
   I'm currently an AI/ML Resident at <a href="https://machinelearning.apple.com/">Apple</a>, and affiliated researcher at the <a href="https://www.aicentre.dk/">Pioneer Centre for AI</a>. Previously, I was a Postdoctoral Researcher at the <a href="https://en.itu.dk/">IT University of Copenhagen</a> and completed my Ph.D. at <a href="https://www.polito.it/">Politecnico di Torino</a> in the <a href="https://elite.polito.it/"><span style="white-space: nowrap">e-Lite</span> research group</a> working with <a href="https://www.polito.it/personale?p=luigi.derussis">Luigi De Russis</a>. During my Ph.D., I visited the <a href="https://tail.cc.gatech.edu/">Teachable AI Lab</a> at the <a href="https://www.gatech.edu/">Georgia Institute of Technology</a> working with <a href="https://chrismaclellan.com/">Christopher MacLellan</a>.
</div>
</div>
<h2 class="feature-title"><a href="{{ site.baseurl }}/news/">Latest <span class="feature-title__end">News<span class="feature-title__arrow" aria-hidden="true">&rarr;</span></span></a></h2>
<p class="feature-text">
   Recent updates, achievements, and announcements.
</p>
{% include news-list.html limit=12 variant="home" %}
<h2 class="feature-title"><a href="{{ site.baseurl }}/publications/">Featured Research <span class="feature-title__end">Publications<span class="feature-title__arrow" aria-hidden="true">&rarr;</span></span></a></h2>
<p class="feature-text">
   Latest research for fans of Machine Learning and Human-Computer Interaction.
</p>
<div class="cover-grid l-page">
   {% assign selectedPublications = site.categories.papers | where: "selected", true | sort: 'path' | reverse %}
   {% for feature in selectedPublications limit: 1 %}
   {% include feature.html feature=feature lead=true %}
   {% endfor %}
   <div class="cover-row">
      {% for feature in selectedPublications offset: 1 %}
      {% include feature.html feature=feature %}
      {% endfor %}
      <a class="cover cover--more" href="{{ site.baseurl }}/publications/">
         <span class="cover-more__count">{{ site.categories.papers | size }} papers</span>
         <span class="cover-more__label">All publications <span class="cover-more__arrow" aria-hidden="true">&rarr;</span></span>
      </a>
   </div>
</div>
{% comment %}
  On a phone the papers after the first are one row that is swiped, and these
  arrows do what a swipe does (_includes/js/cover-row.js; _sass/_cover.scss,
  which shows them there and nowhere else).
{% endcomment %}
<div class="cover-pager l-page">
   <div class="pager">
      <span class="pager__pos" aria-live="polite">1 of {{ selectedPublications | size | minus: 1 }}</span>
      <button type="button" class="pager__btn" data-dir="-1" aria-label="Previous paper" disabled>
         <span class="pager__chev pager__chev--left" aria-hidden="true"></span>
      </button>
      <button type="button" class="pager__btn" data-dir="1" aria-label="Next paper">
         <span class="pager__chev pager__chev--right" aria-hidden="true"></span>
      </button>
   </div>
</div>
