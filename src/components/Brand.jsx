import { SEAL } from '../data/constants.js';

// CIT-U seal + app title, used on the login and register pages.
export default function Brand() {
  return (
    <div className="brand">
      <img src={SEAL} alt="CIT-U seal" />
      <div>
        <b>Campus Lost and Found</b>
        <span>Cebu Institute of Technology – University</span>
      </div>
    </div>
  );
}
