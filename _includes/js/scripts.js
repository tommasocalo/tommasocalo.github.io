// cv bibtex toggle

function toggleBibtex(id, trigger) {

	let bibtex = document.getElementById(id);
	let open = bibtex.style.display === 'none';

	bibtex.style.display = open ? 'inline-block' : 'none';
	if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');

}

// The BibTeX chips are links with role="button": Enter works natively, Space
// needs this.
document.addEventListener('keydown', function(e) {
	if (e.key === ' ' && e.target.matches && e.target.matches('a[role="button"]')) {
		e.preventDefault();
		e.target.click();
	}
});

// dissertation youtube video api, loaded only where a page embeds iframe.video

let iframeIds = [];
let iframes = document.querySelectorAll("iframe.video");
iframes.forEach(function(iframe) {
	iframeIds.push(iframe.id);
});

if (iframes.length) {
	const tag = document.createElement('script');
	tag.id = 'iframe-video';
	tag.src = 'https://www.youtube.com/iframe_api';
	const firstScriptTag = document.getElementsByTagName('script')[0];
	firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
}

// create multiple players based on dissertation talk keys
let players = [];
function onYouTubeIframeAPIReady() {
	iframeIds.forEach(function(frameId) {
		player = new YT.Player(frameId, {
			events: {
				'onReady': onPlayerReady
			}
		});
		players.push(player)
	})

	// apply onclick events to each timestamp for each player
	for (let i = 0; i < players.length; i++) {
		let videoIdSelector = '.video-part-link-' + iframeIds[i].split('-')[iframeIds.length - 1]
		const videoLinks = document.querySelectorAll(videoIdSelector);
		Array.from(videoLinks).forEach((linkElement) => {
			linkElement.addEventListener('click', () => {
				const startSecond = linkElement.getAttribute('data-start');
				players[i].seekTo(startSecond);
				players[i].playVideo();
			});
		});	
	}

}

function onPlayerReady(event) {
	// player.mute()
}