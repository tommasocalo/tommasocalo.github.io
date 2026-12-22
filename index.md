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
      <div id="intro-title-socials">
         {% for link in site.data.social-links %}
         {% if link.on-homepage == true %}
         {% include social-link.html link=link %}
         {% endif %}
         {% endfor %}
      </div>
   </div>
</div>
<!-- <hr class="l-middle home-hr"> -->
<nav id="everything-else" class="l-middle" aria-label="Main">
   {% include nav-links.html %}
</nav>
<div class="intro-bio">
   I work on how people interact with AI systems. I'm currently an AI/ML Resident at <img class="intro-logo intro-logo--mono" style="height: 18px; width: auto;" src="/images/apple.svg" alt="" width="24" height="24"> <a href="https://machinelearning.apple.com/">Apple</a>, and affiliated researcher at the <img class="intro-logo" style="height: 24px; width: auto;" src="/images/p1.png" alt="" width="32" height="32"> <a href="https://www.aicentre.dk/">Pioneer Centre for AI</a>. Previously, I was a Postdoctoral Researcher at the <img class="intro-logo" style="width: 16px; height: 16px;" src="/images/itu.png" alt="" width="16" height="16"> <a href="https://en.itu.dk/">IT University of Copenhagen</a> and completed my Ph.D. at <img class="intro-logo" style="width: 24px;" src="/images/polito.jpeg" alt="" width="96" height="96"> <a href="https://www.polito.it/">Politecnico di Torino</a> in the <img class="intro-logo" style="width: 24px;" src="/images/elite.png" alt="" width="126" height="121"> <a href="https://elite.polito.it/"><span style="white-space: nowrap">e-Lite</span> research group</a> working with <a href="https://www.polito.it/personale?p=luigi.derussis">Luigi De Russis</a>. During my Ph.D., I visited the <a href="https://tail.cc.gatech.edu/">Teachable AI Lab</a> at the <a href="https://www.gatech.edu/"><img class="intro-logo" style="width: 24px;" src="/images/gatech.svg" alt="" width="250" height="157"> Georgia Institute of Technology</a> working with <a href="https://chrismaclellan.com/">Christopher MacLellan</a>.
   <div style="height: 1rem"></div>
</div>
</div>
<hr class="l-middle home-hr">
<h2 class="feature-title">Latest <a href="{{ site.baseurl }}/news/">News</a></h2>
<p class="feature-text">
   Recent updates, achievements, and announcements.
</p>
{% include news-list.html limit=12 variant="home" %}
<hr class="l-middle home-hr">
<h2 class="feature-title">Featured <a href="{{ site.baseurl }}/publications/">Research Publications</a></h2>
<p class="feature-text">
   Latest research for fans of Machine Learning and Human-Computer Interaction.
</p>
<div class="cover-wrapper cover-wrapper-3-col l-page">
   {% assign selectedPublications = site.categories.papers | where: "selected", true | sort: 'path' | reverse %}
   {% for feature in selectedPublications %}
   {% include feature.html feature=feature %}
   {% endfor %}
   <a class="cover cover--more" href="{{ site.baseurl }}/publications/">
      <span class="cover-more__count">{{ site.categories.papers | size }} papers</span>
      <span class="cover-more__label">All publications <span class="cover-more__arrow" aria-hidden="true">&rarr;</span></span>
   </a>
</div>
{% comment %}
  On a phone the papers are one row that is swiped, and these arrows do what a
  swipe does (_includes/js/cover-row.js; _sass/_cover.scss, which shows them
  there and nowhere else).
{% endcomment %}
<div class="cover-pager l-page">
   <div class="pager">
      <span class="pager__pos" aria-live="polite">1 of {{ selectedPublications | size }}</span>
      <button type="button" class="pager__btn" data-dir="-1" aria-label="Previous paper" disabled>
         <span class="pager__chev pager__chev--left" aria-hidden="true"></span>
      </button>
      <button type="button" class="pager__btn" data-dir="1" aria-label="Next paper">
         <span class="pager__chev pager__chev--right" aria-hidden="true"></span>
      </button>
   </div>
</div>
