const assert = require('node:assert/strict')
const { load } = require('cheerio')

global.App = { createRequestManager: () => ({}) }
const { Sources } = require('../bundles/AnimeSama/source.js')
const source = new Sources.AnimeSama(load(''))
const parser = source.parser

async function main() {
    assert.equal(parser.parseScanWorkTitle('<h1 id="titreOeuvre">Star-Embracing Swordmaster </h1>'), 'Star-Embracing Swordmaster ')
    assert.equal(parser.parseScanWorkTitle('<h1 id="titreOeuvre">A &amp; B  </h1>'), 'A &amp; B  ')
    assert.equal(parser.parseMetadata('<h1 id="titreOeuvre">Example </h1>').title, 'Example')
    const sparse = parser.parseChapterNames('', { '1': 10, '3': 20 }).filter(c => [1, 3].includes(c.storageId))
    assert.deepEqual(sparse.map(c => c.displayName), ['Chapitre 1', 'Chapitre 3'])
    const originalURL = global.URL
    try {
        global.URL = undefined
        for (const host of ['anime-sama.to', 'anime-sama.tv']) {
            assert.equal(parser.normalizeMangaPath(`https://${host}/catalogue/example/scan/vf/`), '/catalogue/example/')
        }
        assert.equal(parser.normalizeMangaPath('https://example.com/catalogue/example/'), undefined)
        const card = `<div class="as-carte"><a href="https://anime-sama.tv/catalogue/example/scan/vf/">
            <div class="as-carte-image"><img src="/cover.webp"></div>
            <div class="as-carte-badges"><span class="as-badge as-badge-webtoon">Webcomic</span></div>
            <h3 class="as-carte-titre">Example</h3>
            <div class="as-carte-info"><span>Chapitre 12</span><span>Hier</span></div>
        </a></div>`
        const latest = parser.parseLatestScans(`<div id="containerAjoutsScans">${card}</div>`)
        assert.equal(latest.length, 1)
        assert.equal(latest[0].image, 'https://anime-sama.tv/cover.webp')
        assert.equal(latest[0].subtitle, 'Webcomic · Chapitre 12')
        const catalogue = parser.parseSearchCards(`<div id="list_catalog">${card}</div>`)
        assert.equal(catalogue[0].id, latest[0].id)
        assert.deepEqual(catalogue[0].genres, ['Webcomic'])
    } finally {
        global.URL = originalURL
    }
    source.get = async () => { throw new Error('HTTP 503 test failure') }
    await assert.rejects(() => source.getHomePageSections(() => {}), /HTTP 503 test failure/)
    source.get = async () => '<html>Unexpected layout</html>'
    await assert.rejects(() => source.getHomePageSections(() => {}), /layout may have changed/)
    console.log('Domain migration, current cards and homepage error regressions passed')
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
