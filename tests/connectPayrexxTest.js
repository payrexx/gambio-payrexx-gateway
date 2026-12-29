/**
 * The connect listener only accepts a message from the login window it opened and from the login origin of the selected
 * platform. Runs the real connect.js with window and document stubs, no dependencies.
 *
 * Run:
 *   node tests/connectPayrexxTest.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const plugin = path.join(__dirname, '../GXModules/Payrexx/PayrexxPaymentGateway');
const source = fs.readFileSync(path.join(plugin, 'Admin/ui/assets/connect.js'), 'utf8');

function setup(platform = 'payrexx.com') {
    const state = { saved: [] };
    let onClick;
    let onMessage;
    const elements = {
        'connect-platform-button': { disabled: false, addEventListener: (type, handler) => { onClick = handler; } },
        'platform-select': { value: platform },
        instance_name: { value: '' },
        api_key: { value: '' },
        'payrexx-settings-form': {
            submit: () => state.saved.push([elements.instance_name.value, elements.api_key.value]),
        },
    };
    const element = () => ({ classList: { add() {} }, setAttribute() {}, appendChild() {} });
    vm.runInNewContext(source, {
        URL,
        console,
        setInterval: (check) => { state.tick = check; },
        clearInterval: () => {},
        document: {
            getElementById: (id) => elements[id],
            getElementsByClassName: () => [element()],
            createElement: element,
        },
        window: {
            screenLeft: 0, screenTop: 0, innerWidth: 1000, innerHeight: 1000,
            addEventListener: (type, handler) => { onMessage = handler; },
            open: (url) => { state.url = url; return state.popup; },
        },
    });
    state.elements = elements;
    state.connect = () => { state.popup = { closed: false }; onClick({ preventDefault() {} }); return state.popup; };
    state.message = (origin, from, data = { instance: { name: 'shop', apikey: 'key' } }) => onMessage({ origin, source: from, data });
    return state;
}

let passed = 0;
let failed = 0;
function test(name, expected, fn) {
    let actual;
    try { actual = JSON.stringify(fn()); } catch (e) { actual = e.message; }
    if (actual === JSON.stringify(expected)) { passed++; console.log(`  PASS  ${name}`); return; }
    failed++;
    console.log(`  FAIL  ${name}\n        -> expected ${JSON.stringify(expected)}, got ${actual}`);
}

const saved = [['shop', 'key']];
const platforms = [...fs.readFileSync(path.join(plugin, 'Classes/Config/PayrexxConfig.php'), 'utf8')
    .match(/function getPlatforms[\s\S]*?\];/)[0].matchAll(/'([^']+)'/g)].map((m) => m[1]);
test('platforms are read from the plugin', true, () => platforms.includes('payrexx.com'));
for (const platform of platforms) {
    test(`login window of ${platform} is saved`, saved, () => {
        const s = setup(platform); const popup = s.connect();
        s.message(new URL(s.url).origin, popup);
        return s.saved;
    });
}
test('message without a started connect is ignored', [], () => {
    const s = setup();
    s.message('https://login.payrexx.com', {});
    s.message('https://login.payrexx.com', null);
    return s.saved;
});
test('message of another window is ignored', [], () => {
    const s = setup(); s.connect();
    s.message('https://login.payrexx.com', {});
    return s.saved;
});
for (const origin of ['https://example.test', 'http://login.payrexx.com', 'https://login.payrexx.com.example.test', 'https://login.ideal-pay.ch', 'null']) {
    test(`message from ${origin} is ignored`, [], () => {
        const s = setup(); const popup = s.connect();
        s.message(origin, popup);
        return s.saved;
    });
}
test('an ignored message does not end the connect', saved, () => {
    const s = setup(); const popup = s.connect();
    s.message('https://example.test', {});
    s.message('https://login.payrexx.com', popup);
    return s.saved;
});
test('platform changed after opening: the opened login still counts', saved, () => {
    const s = setup(); const popup = s.connect(); s.elements['platform-select'].value = 'ideal-pay.ch';
    s.message('https://login.payrexx.com', popup);
    return s.saved;
});
test('message right after the window closed is saved', saved, () => {
    const s = setup(); const popup = s.connect(); popup.closed = true; s.tick();
    s.message('https://login.payrexx.com', popup);
    return s.saved;
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
