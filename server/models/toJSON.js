// Shared by every schema: how a document looks when it is sent as JSON.
// Clients get "id" (a string) instead of MongoDB's "_id", and never see "__v".

const toJSON = {
  versionKey: false, // leaves out __v
  transform(doc, ret) {
    const { _id, ...fields } = ret;
    return { id: String(_id), ...fields };
  },
};

export default toJSON;
