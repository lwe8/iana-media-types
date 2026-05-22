import fs from "node:fs";
/**
 *
 * @param {string} txt
 */
async function getMime(txt) {
    const headerRegexp = /^\s*Name\s*Template\s*Reference\s*$/;
    const lastRegexp = /\s*Contact Information\s*$/;
    const topLevelTypes = [
        "application",
        "audio",
        "example",
        "font",
        "haptics",
        "image",
        "message",
        "model",
        "multipart",
        "text",
        "video",
    ];
    const sectionHeaders = new Set(topLevelTypes);
    const mime = Object.fromEntries(topLevelTypes.map((type) => [type, {}]));
    const mimeKeys = [];
    /**
     * @param {string} line
     * @returns {string | undefined}
     */
    function getSectionName(line) {
        const value = line.trim();
        return sectionHeaders.has(value) ? value : undefined;
    }

    /**
     * @param {Record<string, string>} section
     * @param {string} sectionName
     * @param {string} line
     * @param {string[]} mimeKeys
     */
    function addMimeEntry(section, sectionName, line, mimeKeys) {
        const items = line.trimStart().split(/\s+/);
        const subtype = items[0];
        const value = items.find((item) => item.startsWith(`${sectionName}/`));
        if (subtype && value) {
            section[subtype] = value;
            mimeKeys.push(subtype);
        }
    }
    let currentSection;
    let readyForEntries = false;
    let last_update = "";

    for (const line of txt.split("\n")) {
        if (lastRegexp.test(line)) {
            break;
        }
        if (/^\s*Last Updated\s*$/.test(line)) {
            const idx = txt.split("\n").indexOf(line);
            last_update = txt.split("\n")[idx + 1].trim();
        }
        const sectionName = getSectionName(line);
        if (sectionName) {
            currentSection = sectionName;
            readyForEntries = false;
            continue;
        }

        if (!currentSection) {
            continue;
        }

        if (!readyForEntries) {
            if (headerRegexp.test(line)) {
                readyForEntries = true;
            }
            continue;
        }

        if (line.trim() === "") {
            continue;
        }

        addMimeEntry(mime[currentSection], currentSection, line, mimeKeys);
    }

    const mimeJS = `// cspell:disable\nexport type MimeList={
        application:Record<string,string>;
        audio:Record<string,string>;
        example:Record<string,string>;
        font:Record<string,string>;
        haptics:Record<string,string>;
        image:Record<string,string>;
        message:Record<string,string>;
        model:Record<string,string>;
        multipart:Record<string,string>;
        text:Record<string,string>;
        video:Record<string,string>;
    };\nexport const lastUpdated = "${last_update}"\nexport const mimeList: MimeList = ${JSON.stringify(mime, null, 2)}`.trim();
    const mimeKeysJS =
        `// cspell:disable\nexport const mimeKeys = ${JSON.stringify(mimeKeys)} as const\n\nexport type MimeKey = (typeof mimeKeys)[number];\n`.trim();

    await fs.promises.writeFile("src/iana/mimeList.ts", mimeJS);
    await fs.promises.writeFile("src/iana/mimeKeys.ts", mimeKeysJS);
}

async function main() {
    const res = await fetch(
        "https://www.iana.org/assignments/media-types/media-types.txt",
    );
    if (res.ok) {
        const txt = await res.text();
        await getMime(txt);
    }
}

await main();
