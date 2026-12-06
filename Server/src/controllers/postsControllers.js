const { conn: sequelize, Post, User, Like, Matches } = require("../DB_config");
const { transporter } = require("../config/mailer");
const { postCreated } = require("../utils/mailObjects");
const { Op } = require("sequelize");
const { assertAllowedText } = require("../utils/contentModeration");
const { getPremiumAccess } = require("../utils/premiumAccess");

exports.getAllPosts = async () => {
  try {
    const Posts = await Post.findAll({
      attributes: {
        include: [
          [
            sequelize.fn("COUNT", sequelize.col("ReceivedLikes.id")),
            "likesCount",
          ],
        ],
      },

      include: [
        {
          model: Like,
          as: "ReceivedLikes",
          attributes: [],
          required: false,

          include: [
            {
              model: Post,
              as: "MyPost",
              attributes: [],
              required: true,
              where: { Deshabilitado: null }, // 🔥 solo likes válidos
            },
          ],
        },
      ],

      order: [["id", "ASC"]],
      group: ["Post.id"],
    });

    return Posts;

  } catch (error) {
    throw "Ocurrió un error al traer las publicaciones: " + error;
  }
};

exports.getAllDisabled = async () => {
  try {
    const disabledPosts = await Post.findAll({
      paranoid: false,
      where: { Deshabilitado: { [Op.not]: null } },
    });

    return disabledPosts;
  } catch (error) {
    throw "Ocurrió un error al traer las publicaciones: " + error;
  }
};

exports.getAllExisting = async () => {
  try {
    const existingPosts = await Post.findAll({
      paranoid: false,
      order: [["id", "ASC"]],
    });

    return existingPosts;
  } catch (error) {
    throw "Ocurrió un error al traer las publicaciones: " + error;
  }
};

exports.getPostById = async (id) => {
  try {
    const postById = await Post.findByPk(id, {
      include: {
        model: User,
        as: "owner",
        attributes: ["id", "username", "image"],
      },
    });

    if (!postById) {
      throw new Error("No post found with the specified id");
    }

    const postData = postById.toJSON();

    // Mantenemos "User" para no romper tu frontend actual.
    return {
      ...postData,
      User: postData.owner,
    };
  } catch (error) {
    throw error;
  }
};

exports.getPostsByCategory = async (category) => {
  try {
    const posts = await Post.findAll({
      where: {
        category: category,
      },
    });

    return posts;
  } catch (error) {
    throw error;
  }
};

exports.createPost = async (postData) => {
  try {
    assertAllowedText(postData.title, postData.description);
    const posteos = await Post.findAll({
      where: {
        UserId: postData.UserId,
        Deshabilitado: null,
      },
    });

    const usuario = await User.findByPk(postData.UserId);

    if (posteos.length >= 3 && (await getPremiumAccess(usuario)).plan !== "premium") {
      throw new Error(
        "Solo los usuarios premium pueden tener mas de tres publicacion a la vez!",
      );
    } else {
      const newPost = await Post.create(postData);
      return newPost;
    }
  } catch (error) {
    throw new Error(error.message);
    // throw error;
  }
};

exports.updatePost = async (id, updatedData) => {
  try {
    const post = await Post.findByPk(id);

    if (!post) {
      throw new Error("Post not found");
    }

    assertAllowedText(updatedData.title ?? post.title, updatedData.description ?? post.description);
    await post.update(updatedData);

    return post;
  } catch (error) {
    throw error;
  }
};

exports.deletePost = async (id) => {
  const transaction = await sequelize.transaction();

  try {
    // 🔒 Lock para evitar race conditions
    const post = await Post.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      paranoid: false, // por si estaba soft-deleted
    });

    if (!post) {
      throw new Error("Post not found");
    }

    // 🧹 Borrar dependencias primero (orden importante)
    await Promise.all([
      Like.destroy({
        where: {
          [Op.or]: [{ myPostId: id }, { likedPostId: id }],
        },
        force: true,
        transaction,
      }),

      Matches.destroy({
        where: {
          [Op.or]: [{ PostId1: id }, { PostId2: id }],
        },
        force: true,
        transaction,
      }),
    ]);

    // 💀 Hard delete del post
    await post.destroy({
      force: true,
      transaction,
    });

    await transaction.commit();

    return {
      success: true,
      deletedId: id,
    };
  } catch (error) {
    await transaction.rollback();
    console.error("HARD DELETE POST ERROR:", error);
    throw error;
  }
};

exports.getPostsByProvince = async (provincia) => {
  const posts = await Post.findAll();
  const provinceFilter = posts.filter((post) => {
    return post.ubication.startsWith(`${provincia}`);
  });
  return provinceFilter;
};

exports.getPostsByLocality = async (localidad) => {
  const posts = await Post.findAll();
  const localityFilter = posts.filter((post) => {
    return post.ubication.endsWith(`${localidad}`);
  });
  return localityFilter;
};

exports.restorePost = async (id) => {
  try {
    const postDisabled = await Post.findByPk(id, { paranoid: false });

    if (!postDisabled) {
      throw new Error("La publicacion que intenta restaurar no se encuentra.");
    }

    await postDisabled.restore();
    return postDisabled;
  } catch (error) {
    throw error;
  }
};

exports.disablePost = async (id) => {
  try {
    const post = await Post.findByPk(id);

    if (!post) {
      throw new Error(
        "La publicación que intenta deshabilitar no se encuentra.",
      );
    }

    await post.destroy(); // Soft delete si paranoid: true
    return post;
  } catch (error) {
    throw error;
  }
};

exports.getPostsByUserId = async (userId) => {
  try {
    const posts = await Post.findAll({
      where: { UserId: userId, Deshabilitado: null },
    });
    return posts;
  } catch (error) {
    throw error;
  }
};



