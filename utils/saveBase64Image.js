const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const saveBase64Image = (base64String, folder = 'uploads') => {
  if (!base64String || !base64String.startsWith('data:image')) {
    return null;
  }

  const matches = base64String.match(/^data:image\/(\w+);base64,/);
  if (!matches) return null;

  const ext = matches[1];
  const fileName = `${uuidv4()}.${ext}`;

  const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');

  const uploadPath = path.join(__dirname, '..', folder);

  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const filePath = path.join(uploadPath, fileName);

  fs.writeFileSync(filePath, base64Data, 'base64');

  // ✅ FIX HERE
  return `/${folder}/${fileName}`;
};

module.exports = saveBase64Image;