import Register from "./Register";
import Articles from "./Articles";
import Follow from "./Follow";
import ArticleFavorite from "./ArticleFavorite";
import Comment from "./Comment";

Register.hasMany(Articles, {
    foreignKey: "authorId",
    as: "articles",
});

Articles.belongsTo(Register, {
    foreignKey: "authorId",
    as: "author",
});

Register.hasMany(Follow, {
    foreignKey: "followerId",
    as: "following",
});

Register.hasMany(Follow, {
    foreignKey: "followingId",
    as: "followers",
});

Follow.belongsTo(Register, {
    foreignKey: "followerId",
    as: "follower",
});

Follow.belongsTo(Register, {
    foreignKey: "followingId",
    as: "followedUser",
});

Articles.hasMany(ArticleFavorite, {
    foreignKey: "articleId",
    as: "favorites",
});

ArticleFavorite.belongsTo(Articles, {
    foreignKey: "articleId",
    as: "article",
});

Register.hasMany(ArticleFavorite, {
    foreignKey: "userId",
    as: "articleFavorites",
});

ArticleFavorite.belongsTo(Register, {
    foreignKey: "userId",
    as: "user",
});

Articles.hasMany(Comment, {
  foreignKey: "articleId",
  as: "comments",
});

Comment.belongsTo(Articles, {
  foreignKey: "articleId",
  as: "article",
});

Register.hasMany(Comment, {
  foreignKey: "authorId",
  as: "comments",
});

Comment.belongsTo(Register, {
  foreignKey: "authorId",
  as: "author",
});

export { Register, Articles, Follow, ArticleFavorite, Comment };