// An optional photo input for forms. When editing something that already has a photo,
// it shows a small preview and a "Remove photo" checkbox.
// Read the result with readPhotoField() from lib/photo.js.
export default function PhotoPicker({ id, label = 'Photo (optional)', current = '', hint }) {
  return (
    <>
      <label htmlFor={id}>{current ? `${label.replace(' (optional)', '')} – replace (optional)` : label}</label>
      {current && <img className="photo-preview" src={current} alt="Current photo" />}
      <input id={id} type="file" accept="image/*" name="photo" />
      {hint && <p className="sub">{hint}</p>}
      {current && (
        <label className="pick">
          <input type="checkbox" name="removePhoto" />
          <span>Remove the current photo</span>
        </label>
      )}
    </>
  );
}
