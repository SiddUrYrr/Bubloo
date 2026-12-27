const test = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongodb');
const { deleteBot } = require('./botUtilities.cjs');

function createCollections({ ownerId, botId, imageId }) {
    let botDeleted = false;
    let imageDeleted = false;
    let ownerUpdated = false;

    return {
        botsCollection: {
            findOne: async (filter) => filter._id.equals(botId)
                ? { _id: botId, image_id: imageId }
                : null,
            deleteOne: async (filter) => {
                if (!filter._id.equals(botId)) return { deletedCount: 0 };
                botDeleted = true;
                return { deletedCount: 1 };
            }
        },
        usersCollection: {
            findOne: async (filter) => filter._id.equals(ownerId) && filter.bots.equals(botId)
                ? { _id: ownerId, bots: [botId] }
                : null,
            updateOne: async (filter) => {
                ownerUpdated = filter._id.equals(ownerId) && filter.bots.equals(botId);
                return { matchedCount: ownerUpdated ? 1 : 0 };
            }
        },
        botImagesBucket: {
            delete: async (id) => {
                imageDeleted = id.equals(imageId);
            }
        },
        result: () => ({ botDeleted, imageDeleted, ownerUpdated })
    };
}

test('refuses to delete a bot that is not linked to the requesting user', async () => {
    const ownerId = new ObjectId();
    const botId = new ObjectId();
    const imageId = new ObjectId();
    const collections = createCollections({ ownerId, botId, imageId });

    await assert.rejects(
        deleteBot(
            collections.botsCollection,
            collections.usersCollection,
            collections.botImagesBucket,
            botId,
            new ObjectId().toString()
        ),
        /Bot not found/
    );
    assert.deepEqual(collections.result(), {
        botDeleted: false,
        imageDeleted: false,
        ownerUpdated: false
    });
});

test('deletes an owned bot and its stored image', async () => {
    const ownerId = new ObjectId();
    const botId = new ObjectId();
    const imageId = new ObjectId();
    const collections = createCollections({ ownerId, botId, imageId });

    await deleteBot(
        collections.botsCollection,
        collections.usersCollection,
        collections.botImagesBucket,
        botId,
        ownerId
    );

    assert.deepEqual(collections.result(), {
        botDeleted: true,
        imageDeleted: true,
        ownerUpdated: true
    });
});
