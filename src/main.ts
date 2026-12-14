import { greeting } from './greeting';

const status = document.querySelector<HTMLParagraphElement>('#status');
if (status) {
  status.textContent = greeting('wordverse');
}
