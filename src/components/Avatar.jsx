// A round profile picture, or the first letter of the name when there's no photo.
export default function Avatar({ name = '', photo = '', size = 64 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.44) };

  return photo
    ? <img className="avatar" src={photo} alt={`${name}'s profile photo`} style={style} />
    : <div className="avatar" aria-hidden="true" style={style}>{name.trim()[0]?.toUpperCase()}</div>;
}
