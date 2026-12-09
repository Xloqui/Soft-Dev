import ZoomPhoto from './ZoomPhoto.jsx';

// A round profile picture, or the first letter of the name when there's no photo.
// `zoom`: click the photo to see it full size (staff checking who a student is).
export default function Avatar({ name = '', photo = '', size = 64, zoom = false }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.44) };

  if (photo && zoom) {
    return <ZoomPhoto className="avatar-zoom" src={photo} alt={`${name}'s profile photo`} style={style} />;
  }
  return photo
    ? <img className="avatar" src={photo} alt={`${name}'s profile photo`} style={style} />
    : <div className="avatar" aria-hidden="true" style={style}>{name.trim()[0]?.toUpperCase()}</div>;
}
