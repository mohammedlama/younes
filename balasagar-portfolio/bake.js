const express = require('express');
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3000;

app.use(express.static(__dirname));

const server = app.listen(port, async () => {
    console.log(`Server listening at http://localhost:${port}`);
    
    try {
        const outDir = path.join(__dirname, 'assets', 'camera-frames');
        if (!fs.existsSync(outDir)) {
            fs.mkdirSync(outDir, { recursive: true });
        }

        const browser = await puppeteer.launch({ headless: 'new' });
        const page = await browser.newPage();
        
        // Emulate mobile/square high-res for the sequence
        await page.setViewport({ width: 1200, height: 1200, deviceScaleFactor: 1 });
        
        console.log("Navigating to page...");
        await page.goto(`http://localhost:${port}/?bake=true`, { waitUntil: 'networkidle0' });
        
        console.log("Waiting for scene and renderer...");
        await page.waitForFunction('window.__bakeSetProgress !== undefined', { timeout: 10000 });
        
        // Hide UI elements to ensure clean background if needed
        await page.evaluate(() => {
            document.body.style.background = 'transparent';
        });

        const canvasElement = await page.$('#bg-camera');
        
        const frameCount = 60;
        console.log(`Starting to bake ${frameCount} frames...`);
        
        for (let i = 0; i < frameCount; i++) {
            const progress = i / (frameCount - 1);
            
            // Set camera position
            await page.evaluate((p) => {
                window.__bakeSetProgress(p);
            }, progress);
            
            // Wait a tiny bit for render to settle
            await new Promise(r => setTimeout(r, 100));
            
            const frameNum = i.toString().padStart(2, '0');
            const outputPath = path.join(outDir, `frame_${frameNum}.webp`);
            
            await canvasElement.screenshot({
                path: outputPath,
                type: 'webp',
                quality: 90,
                omitBackground: true
            });
            
            console.log(`Baked frame ${frameNum}`);
        }
        
        console.log("Baking complete!");
        await browser.close();
    } catch (err) {
        console.error("Error during baking:", err);
    } finally {
        server.close();
    }
});
