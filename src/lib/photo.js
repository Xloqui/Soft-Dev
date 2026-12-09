// Shrinks an uploaded photo to a JPEG data URL whose longest side is at most `maxSide` px
// (big enough for staff to zoom in and check details). Resolves to '' when there is no usable photo.
export function readPhoto(file, maxSide = 1280) {
  return new Promise(resolve => {
    if (!(file && file.size)) {
      resolve('');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };

      img.onerror = () => resolve('');
      img.src = reader.result;
    };

    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

// Reads a <PhotoPicker> from a submitted form.
// Returns: a data URL (new photo), '' (remove the photo), or undefined (keep the current one).
export async function readPhotoField(form) {
  const data = new FormData(form);
  const photo = await readPhoto(data.get('photo'));
  if (photo) return photo;
  return data.get('removePhoto') ? '' : undefined;
}
