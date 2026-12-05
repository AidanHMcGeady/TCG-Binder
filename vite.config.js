import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const imageRoutePrefix = "/api/yugioh/images/";
const maxImageSizeBytes = 8 * 1024 * 1024;
const imageCacheDirectory = path.resolve(
	process.cwd(),
	".cache",
	"yugioh-images",
);
const pendingDownloads = new Map();

async function getCachedImage(cardId) {
	const cachedPath = path.join(imageCacheDirectory, `${cardId}.jpg`);
	try {
		return await readFile(cachedPath);
	} catch (error) {
		if (error.code !== "ENOENT") throw error;
	}

	let download = pendingDownloads.get(cardId);
	if (!download) {
		download = downloadImage(cardId, cachedPath);
		pendingDownloads.set(cardId, download);
	}

	try {
		return await download;
	} finally {
		if (pendingDownloads.get(cardId) === download) {
			pendingDownloads.delete(cardId);
		}
	}
}

async function downloadImage(cardId, cachedPath) {
	const upstreamResponse = await fetch(
		`https://images.ygoprodeck.com/images/cards/${cardId}.jpg`,
		{
			headers: { Accept: "image/jpeg" },
			redirect: "error",
		},
	);
	if (!upstreamResponse.ok) {
		const error = new Error(
			`YGOPRODeck returned ${upstreamResponse.status} for card ${cardId}.`,
		);
		error.statusCode = upstreamResponse.status === 404 ? 404 : 502;
		throw error;
	}

	const contentType = upstreamResponse.headers
		.get("content-type")
		?.split(";")[0]
		.trim()
		.toLowerCase();
	if (contentType !== "image/jpeg") {
		throw new Error("YGOPRODeck returned an unsupported image format.");
	}

	const contentLength = Number(upstreamResponse.headers.get("content-length"));
	if (contentLength > maxImageSizeBytes) {
		throw new Error("Yu-Gi-Oh! card image exceeds the cache size limit.");
	}

	const image = Buffer.from(await upstreamResponse.arrayBuffer());
	if (image.length === 0 || image.length > maxImageSizeBytes) {
		throw new Error("Yu-Gi-Oh! card image has an invalid size.");
	}

	await mkdir(imageCacheDirectory, { recursive: true });
	const temporaryPath = `${cachedPath}.${process.pid}.${Date.now()}.tmp`;
	await writeFile(temporaryPath, image);
	await rename(temporaryPath, cachedPath);
	return image;
}

function respondWithError(response, statusCode, message) {
	response.statusCode = statusCode;
	response.setHeader("Content-Type", "text/plain; charset=utf-8");
	response.end(message);
}

function yugiohImageCacheMiddleware(request, response, next) {
	const requestUrl = new URL(request.url || "/", "http://localhost");
	if (!requestUrl.pathname.startsWith(imageRoutePrefix)) {
		next();
		return;
	}
	if (request.method !== "GET") {
		response.setHeader("Allow", "GET");
		respondWithError(response, 405, "Only GET requests are supported.");
		return;
	}

	const imageMatch = /^(\d{1,12})\.jpg$/.exec(
		requestUrl.pathname.slice(imageRoutePrefix.length),
	);
	if (!imageMatch) {
		respondWithError(response, 400, "Invalid Yu-Gi-Oh! card image ID.");
		return;
	}

	getCachedImage(imageMatch[1])
		.then((image) => {
			response.statusCode = 200;
			response.setHeader("Content-Type", "image/jpeg");
			response.setHeader(
				"Cache-Control",
				"public, max-age=31536000, immutable",
			);
			response.end(image);
		})
		.catch((error) => {
			const statusCode = Number.isInteger(error.statusCode)
				? error.statusCode
				: 502;
			console.error(
				`Yu-Gi-Oh! image cache failed for card ${imageMatch[1]}:`,
				error,
			);
			respondWithError(
				response,
				statusCode,
				"Could not download this Yu-Gi-Oh! card image.",
			);
		});
}

function yugiohImageCachePlugin() {
	return {
		name: "yugioh-image-cache",
		configureServer(server) {
			server.middlewares.use(yugiohImageCacheMiddleware);
		},
		configurePreviewServer(server) {
			server.middlewares.use(yugiohImageCacheMiddleware);
		},
	};
}

export default defineConfig({
	plugins: [react(), yugiohImageCachePlugin()],
});
