---
layout: home
title: Home
---
<div id="intro-wrapper" class="l-text">
<div id="intro-title-wrapper">
   <div id="intro-image-wrapper">
      <img id="intro-image" src="/images/portrait.jpeg" alt="Portrait of Tommaso Calò">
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
   I work on how people interact with AI systems. I'm currently an AI/ML Resident at <img class="intro-logo intro-logo--mono" style="height: 18px; width: auto;" src="/images/apple.svg" alt=""> <a href="https://machinelearning.apple.com/">Apple</a>, and affiliated researcher at the <img class="intro-logo" style="height: 24px; width: auto;" src="/images/p1.png" alt=""> <a href="https://www.aicentre.dk/">Pioneer Centre for AI</a>. Previously, I was a Postdoctoral Researcher at the <img class="intro-logo" style="width: 16px; height: 16px;" src="/images/itu.png" alt=""> <a href="https://en.itu.dk/">IT University of Copenhagen</a> and completed my Ph.D. at <img class="intro-logo" style="width: 24px;" src="/images/polito.jpeg" alt=""> <a href="https://www.polito.it/">Politecnico di Torino</a> in the <img class="intro-logo" style="width: 24px;" src="/images/elite.png" alt=""> <a href="https://elite.polito.it/"><span style="white-space: nowrap">e-Lite</span> research group</a> under the supervision of <a href="https://www.polito.it/personale?p=luigi.derussis">Luigi De Russis</a>. During my Ph.D., I visited the <a href="https://tail.cc.gatech.edu/">Teachable AI Lab</a> at the <a href="https://www.gatech.edu/"><img class="intro-logo" style="width: 24px;" src="/images/gatech.svg" alt=""> Georgia Institute of Technology</a> under the supervision of <a href="https://chrismaclellan.com/">Christopher MacLellan</a>.
   <div style="height: 1rem"></div>
</div>
</div>
<hr class="l-middle home-hr">
<h2 class="feature-title">Latest <a href="{{ site.baseurl }}/news/">News</a></h2>
<p class="feature-text">
   Recent updates, achievements, and announcements.
</p>
{% include news-list.html limit=12 variant="home" window=3 %}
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
