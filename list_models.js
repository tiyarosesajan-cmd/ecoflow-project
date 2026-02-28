const https = require('https');

https.get('https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyDo-r56SU5giHqM8sVeLDsZypSsDuNDSKE', (resp) => {
    let data = '';
    resp.on('data', (chunk) => { data += chunk; });
    resp.on('end', () => {
        const json = JSON.parse(data);
        const models = json.models.map(m => m.name);
        console.log(models.join('\n'));
    });
}).on("error", (err) => {
    console.log("Error: " + err.message);
});
