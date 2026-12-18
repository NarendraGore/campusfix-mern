import { Link } from 'react-router-dom';
import { buttonClasses } from '../utils/buttonStyles.js';

export default function LinkButton({
  to,
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  return (
    <Link to={to} className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
