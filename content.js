const genresYmlUrl = chrome.runtime.getURL("lib/Genrhizome/genres.yml");

let currentUrl = window.location.href;
let processedUrl = null;

const style = `
    display: inline-block;
    margin: 0.3em;
    padding: 0.2em 0.6em;
    background: #eeeeee;
    border-radius: 999px;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.18);
`;

function checkForNavigation() {
	const url = window.location.href;
	if (url !== currentUrl) {
		currentUrl = url;
		document.querySelectorAll('[data-added-by="chrome-extension::Nixinova::GenreStackFM"]').forEach((element) => element.remove());
	}

	if (url === processedUrl) return;
	const [, root] = new URL(url).pathname.split("/").map(decodeURIComponent);
	if (root !== "music") {
		processedUrl = url;
		return;
	}
	if (!document.querySelector(".catalogue-tags")) return;

	processedUrl = url;
	stackGenreTags(url);
}

async function stackGenreTags(pageUrl) {
	const genreParents = await getGenreParents();
	if (pageUrl !== window.location.href) return;

	const userAppliedTags = [...document.querySelectorAll('ul.tags-list:has(a[href*="/user/"]) a')].map((x) => x.innerText);

	const outputTarget = document.querySelector(".catalogue-tags")?.parentElement?.parentElement?.parentElement;
	if (!outputTarget) return;

	const appliedGenres = new Set(userAppliedTags);
	const genresWithAppliedChildren = new Set();
	for (const genre of appliedGenres) {
		for (const parent of genreParents[genre] ?? []) {
			if (appliedGenres.has(parent)) {
				genresWithAppliedChildren.add(parent);
			}
		}
	}
	const bottomGenres = [...appliedGenres].filter((genre) => !genresWithAppliedChildren.has(genre));
	const output = bottomGenres.map((genre) => generateOutputPart(appliedGenres, genreParents, genre, 0)).join("");

	outputTarget.outerHTML += `
        <div data-added-by="chrome-extension::Nixinova::GenreStackFM">
            ${output}
        </div>
    `;
}

async function getGenreParents() {
	const response = await fetch(genresYmlUrl);
	if (!response.ok) {
		throw new Error(`Failed to load genre hierarchy (${response.status} ${response.statusText})`);
	}
	const ymlText = await response.text();
	let genreParents = {};
	for (const [index, rawLine] of ymlText.split(/\r?\n/).entries()) {
		const line = rawLine.trim();
		if (!line) continue;
		if (line.startsWith("#")) continue;
		const matches = line.match(/^- (.+?): \[(.*)\]$/);
		if (!matches) {
			throw new Error(`Invalid genre hierarchy entry at line ${index + 1}: ${rawLine}`);
		}
		const genreName = matches[1].trim();
		const parents = matches[2]
			.split(",")
			.map((x) => x.trim())
			.filter((x) => x);
		genreParents[genreName] = parents;
	}
	return genreParents;
}

function generateOutputPart(appliedGenres, genreParents, genre, depth, ancestors = new Set()) {
	if (ancestors.has(genre)) return "";
	const nextAncestors = new Set(ancestors).add(genre);
	const textColour = appliedGenres.has(genre) ? "" : "color: red;";
	const wrapperStyle = `margin-left: ${depth * 32}px; font-size: ${10 - depth}0%;`;
	let text = `<div style="${wrapperStyle}"><span style="${style} ${textColour}">${genre}</span></div>`;
	for (const parent of genreParents[genre] ?? []) {
		text += generateOutputPart(appliedGenres, genreParents, parent, depth + 1, nextAncestors);
	}
	return text;
}

const navigationObserver = new MutationObserver(checkForNavigation);
navigationObserver.observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("popstate", checkForNavigation);
window.addEventListener("hashchange", checkForNavigation);
checkForNavigation();
