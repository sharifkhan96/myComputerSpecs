import Modal from "./Modal";
import GpuCards from "./GpuCards";

export default function GpuDetailModal({ onClose, status }) {
  return (
    <Modal title="GPU" onClose={onClose}>
      <GpuCards gpus={status?.gpus} />
    </Modal>
  );
}
