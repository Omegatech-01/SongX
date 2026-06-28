import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Readable } from "stream";

const startServer = async () => {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get("/api/search/spotify", async (req, res) => {
    try {
      const query = req.query.query;
      if (!query) return res.status(400).json({ error: "Query is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/Search/Spotify?query=${encodeURIComponent(query as string)}&type=tracks&preview=true`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to search Spotify" });
    }
  });

  app.get("/api/search/youtube", async (req, res) => {
    try {
      const query = req.query.query;
      if (!query) return res.status(400).json({ error: "Query is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/Search/yt-mp3?query=${encodeURIComponent(query as string)}&limit=15`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to search YouTube" });
    }
  });

  app.get("/api/search/bili", async (req, res) => {
    try {
      const query = req.query.q;
      if (!query) return res.status(400).json({ error: "Query is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/Search/bili?q=${encodeURIComponent(query as string)}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to search Bilibili" });
    }
  });

  app.get("/api/download/bilidl", async (req, res) => {
    try {
      const url = req.query.url;
      if (!url) return res.status(400).json({ error: "URL is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/download/bilidl?url=${encodeURIComponent(url as string)}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to download from Bilibili" });
    }
  });

  app.get("/api/download/all", async (req, res) => {
    try {
      const url = req.query.url;
      if (!url) return res.status(400).json({ error: "URL is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/download/all?url=${encodeURIComponent(url as string)}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to get download links" });
    }
  });

  app.get("/api/download/yt-mate", async (req, res) => {
    try {
      const url = req.query.url;
      if (!url) return res.status(400).json({ error: "URL is required" });
      const response = await fetch(`https://omegatech-api.dixonomega.tech/api/download/Yt-mate?action=download&url=${encodeURIComponent(url as string)}`);
      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to download via Yt-mate" });
    }
  });

  app.get("/api/stream/track", async (req, res) => {
    try {
      const query = req.query.query;
      if (!query) return res.status(400).json({ error: "Query is required" });
      
      const searchRes = await fetch(`https://omegatech-api.dixonomega.tech/api/Search/yt-mp3?query=${encodeURIComponent(query as string)}&limit=1`);
      const searchData = await searchRes.json();
      const firstVideo = searchData.results?.[0];
      
      if (!firstVideo) return res.status(404).json({ error: "No video found" });
      
      const dlRes = await fetch(`https://omegatech-api.dixonomega.tech/api/download/Yt-mate?action=download&url=${encodeURIComponent(firstVideo.url)}`);
      const dlData = await dlRes.json();
      
      res.json(dlData);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to resolve stream" });
    }
  });

  app.get("/api/proxy/video", async (req, res) => {
    try {
      const url = req.query.url as string;
      if (!url) return res.status(400).send("No URL");
      
      const range = req.headers.range;
      const headers: any = {
        "Referer": "https://www.bilibili.com/",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      };
      if (range) {
        headers["Range"] = range;
      }

      const response = await fetch(url, { headers });
      
      response.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      
      res.status(response.status);
      
      if (response.body) {
        Readable.fromWeb(response.body).pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      console.error(error);
      res.status(500).send("Proxy error");
    }
  });

  app.get("/api/download/robust", async (req, res) => {
    try {
      const query = req.query.query as string;
      const url = req.query.url as string;
      const type = req.query.type as string || "audio";
      let filename = req.query.filename as string || `download.${type === 'video' ? 'mp4' : 'mp3'}`;
      filename = filename.replace(/[^a-zA-Z0-9.\-_ ]/g, "");
      
      if (!query && !url) return res.status(400).json({ error: "Query or URL is required" });

      let targetUrl = url;

      if (!targetUrl) {
        const searchRes = await fetch(`https://omegatech-api.dixonomega.tech/api/Search/yt-mp3?query=${encodeURIComponent(query)}&limit=1`);
        const searchData = await searchRes.json();
        const video = searchData.results?.[0];

        if (!video) return res.status(404).json({ error: "No video found" });
        targetUrl = video.url;
      }

      let mediaRes = null;

      const checkUrl = async (url: string) => {
        try {
          const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
          const ct = r.headers.get("content-type") || "";
          if (r.ok && !ct.includes("text/html")) return r;
        } catch(e) {}
        return null;
      };

      try {
        const dlRes1 = await fetch(`https://omegatech-api.dixonomega.tech/api/download/Yt-mate?action=download&url=${encodeURIComponent(targetUrl)}`);
        const dlData1 = await dlRes1.json();
        let url1 = type === 'video' ? (dlData1.data?.mp4?.url) : (dlData1.data?.mp3?.url || dlData1.data?.mp4?.url);
        if (url1) mediaRes = await checkUrl(url1);
      } catch (e) { console.error("API 1 error"); }

      if (!mediaRes) {
        try {
          const dlRes2 = await fetch(`https://omegatech-api.dixonomega.tech/api/download/all?url=${encodeURIComponent(targetUrl)}`);
          const dlData2 = await dlRes2.json();
          let url2 = type === 'video' ? (dlData2.result?.video?.[0]?.url) : (dlData2.result?.audio?.[0]?.url || dlData2.result?.video?.[0]?.url);
          if (url2) mediaRes = await checkUrl(url2);
        } catch(e) { console.error("API 2 error"); }
      }

      if (!mediaRes) {
        return res.status(500).json({ error: "Failed to resolve a valid media stream from any API." });
      }

      const ct = mediaRes.headers.get("content-type") || (type === 'video' ? "video/mp4" : "audio/mpeg");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", ct);
      
      if (mediaRes.body) {
        Readable.fromWeb(mediaRes.body).pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      console.error("Robust download error:", error);
      res.status(500).send("Robust download failed");
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
