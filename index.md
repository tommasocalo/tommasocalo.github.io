---
layout: home
title: Home
---
<div id="intro-wrapper" class="l-text">
<div id="intro-title-wrapper">
   <div id="intro-image-wrapper">
      <img id="intro-image" src="/images/portrait.jpeg">
   </div>
   <div id="intro-title-text-wrapper">
      <h1 id="intro-title">Hi, I'm Tommaso</h1>
      <div id="intro-subtitle">AI/ML Resident at Apple</div>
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
<div id="everything-else" class="l-middle">
   <a href="{{ site.url }}/cv">
      <div><i class="fa fa-portrait icon icon-right-space"></i>CV</div>
   </a>
   <a href="{{ site.url }}/projects">
      <div><i class="fa fa-shapes icon icon-right-space"></i>Projects</div>
   </a>
   <a href="{{ site.url }}/everything-else">
      <div><i class="fa fa-list-ul icon icon-right-space"></i>Everything Else</div>
   </a>
</div>
<div>
   I study how people interact with AI systems, especially the ones that allow non-experts to create digital tools. My research is on <b>generative user interfaces</b> and <b>end-user development</b>: models that turn sketches, screenshots and prompts into working interfaces, and tools that let people inspect and steer the result. I work as an AI/ML Resident at <img class="intro-logo intro-logo--mono" style="height: 18px; width: auto;" src="/images/apple.svg" alt=""> <a href="https://machinelearning.apple.com/">Apple</a>, and I am an affiliated researcher at the <img class="intro-logo" style="height: 24px; width: auto;" src="/images/p1.png"> <a href="https://www.aicentre.dk/">Pioneer Centre for AI</a>. Previously, I was a Postdoctoral Researcher at the <img class="intro-logo" style="width: 16px; height: 16px;" src="/images/itu.png"> <a href="https://en.itu.dk/">IT University of Copenhagen</a> and completed my Ph.D. at <img class="intro-logo" style="width: 24px;" src="/images/polito.jpeg"> <a href="https://www.polito.it/">Politecnico di Torino</a> in the <img class="intro-logo" style="width: 24px;" src="/images/elite.png"> <a href="https://elite.polito.it/">e-Lite research group</a> under the supervision of <a href="https://www.polito.it/personale?p=luigi.derussis">Luigi De Russis</a>. During my Ph.D., I visited the <a href="https://tail.cc.gatech.edu/">Teachable AI Lab</a> at the <a href="https://www.gatech.edu/"><img class="intro-logo" style="width: 24px;" src="/images/gatech.svg"> Georgia Institute of Technology</a> under the supervision of <a href="https://chrismaclellan.com/">Christopher MacLellan</a>.
   <div style="height: 1rem"></div>
</div>
</div>
<hr class="l-middle home-hr">
<h2 class="feature-title">Latest <a href="{{ site.url }}/news">News</a></h2>
<p class="feature-text">
   Recent updates, achievements, and announcements.
</p>
{% include news-list.html limit=12 variant="home" window=3 %}
<hr class="l-middle home-hr">
<h2 class="feature-title">Featured <a href="/cv/#publications">Research Publications</a></h2>
<p class="feature-text">
   Latest research for fans of Machine Learning and Human-Computer Interaction.
</p>
<div class="cover-wrapper cover-wrapper-3-col l-page">
   {% assign sortedPublications = site.categories.papers | sort: 'path'| reverse %}
   {% for feature in sortedPublications %}
   {% if feature.featured == true %}
   {% include feature.html feature=feature %}
   {% endif %}
   {% endfor %}
</div>
<br>