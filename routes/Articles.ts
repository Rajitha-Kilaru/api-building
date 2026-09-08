import { Router } from 'express';
import { createArticles, getArticleById, getArticles, updateArticle, getArticleFeed, deleteArticle, favoriteArticle, unfavoriteArticle } from '../controllers/Articles';

const router = Router();

router.get("/articles", getArticles)
router.post('/articles', createArticles)
router.get("/articles/feed", getArticleFeed)
router.get("/articles/:slug", getArticleById)
router.put("/articles/:slug", updateArticle);
router.delete("/articles/:slug", deleteArticle);
router.post("/articles/:slug/favorite", favoriteArticle);
router.delete("/articles/:slug/favorite", unfavoriteArticle);

export default router;

