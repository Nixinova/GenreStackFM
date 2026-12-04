const [artist, album, track] = window.location.pathname.split("/").slice(4).map(decodeURIComponent);

const genresYmlUrl = chrome.runtime.getURL("genres.yml");

const style = `
    display: inline-block;
    margin: 0.3em;
    padding: 0.2em 0.6em;
    background: #eeeeee;
    border-radius: 999px;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.18);
`;

async function stackGenreTags() {
	const genreParents = await getGenreParents();

	const userAppliedTags = [...document.querySelectorAll('ul.tags-list:has(a[href*="/user/"]) a')].map((x) => x.innerText);

	const outputTarget = document.querySelector(".catalogue-tags").parentElement.parentElement;

	const rootGenres = userAppliedTags.filter((genre) => !genreParents[genre]?.length);
	const output = generateOutputPart(userAppliedTags, genreParents, rootGenres, 0);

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

function generateOutputPart(userAppliedTags, genreParents, genres, depth) {
	let text = "";
	for (const genre of genres) {
		if (!userAppliedTags.includes(genre)) continue;
		text += `<div style="margin-left: ${depth * 32}px;"><span style="${style}">${genre}</span></div>`;
		const subgenres = Object.keys(genreParents).filter((g) => genreParents[g].includes(genre));
		text += generateOutputPart(userAppliedTags, genreParents, subgenres, depth + 1);
	}
	return text;
}

stackGenreTags();
