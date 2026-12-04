const [root, artist, album, track] = window.location.pathname.split("/").slice(3).map(decodeURIComponent);

const genresYmlUrl = chrome.runtime.getURL("genres.yml");

const style = `
    display: inline-block;
    margin: 0.3em;
    padding: 0.2em 0.6em;
    background: #eeeeee;
    border-radius: 999px;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.18);
`;

function run() {
	if (root === "music") {
		stackGenreTags();
	}
}

async function stackGenreTags() {
	const genreParents = await getGenreParents();

	const userAppliedTags = [...document.querySelectorAll('ul.tags-list:has(a[href*="/user/"]) a')].map((x) => x.innerText);

	const outputTarget = document.querySelector(".catalogue-tags").parentElement.parentElement;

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
	const ymlText = await fetch(genresYmlUrl).then((data) => data.text());
	let genreParents = {};
	for (const line of ymlText.split("\n")) {
		if (!line.trim()) continue;
		if (line.startsWith("#")) continue;
		const matches = line.match(/^- (.+?): \[(.*)\]$/) ?? [];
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
	let text = `<div style="margin-left: ${depth * 32}px;"><span style="${style} ${textColour}">${genre}</span></div>`;
	for (const parent of genreParents[genre] ?? []) {
		text += generateOutputPart(appliedGenres, genreParents, parent, depth + 1, nextAncestors);
	}
	return text;
}

run();
