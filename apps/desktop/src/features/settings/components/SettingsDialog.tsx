import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSettingsStore } from '../store/settingsStore';
import './SettingsDialog.css';

const settingsSchema = z.object({
  llmEndpoint: z.string().url('Must be a valid URL'),
  llmModel: z.string().min(1, 'Model name is required'),
  ttsEndpoint: z.string().url('Must be a valid URL'),
  live2dModelUrl: z.string().optional(),
  modelScale: z.coerce.number().min(0.1).max(3.0),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export interface SettingsDialogProps {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const currentSettings = useSettingsStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      llmEndpoint: currentSettings.llmEndpoint,
      llmModel: currentSettings.llmModel,
      ttsEndpoint: currentSettings.ttsEndpoint,
      live2dModelUrl: currentSettings.live2dModelUrl,
      modelScale: currentSettings.modelScale,
    },
  });

  const currentScale = watch('modelScale');

  const onSubmit = (data: SettingsFormData) => {
    currentSettings.setSettings({
      llmEndpoint: data.llmEndpoint,
      llmModel: data.llmModel,
      ttsEndpoint: data.ttsEndpoint,
      live2dModelUrl: data.live2dModelUrl || '',
      modelScale: data.modelScale,
    });
    onClose();
  };

  return (
    <div className="airi-dialog-overlay" onClick={onClose}>
      <div className="airi-panel settings-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0 }}>Configuration Settings</h2>
          <button type="button" className="secondary-button" onClick={onClose} style={{ padding: '6px 12px' }}>Close</button>
        </div>
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label htmlFor="llmEndpoint">LLM Endpoint URL (Ollama)</label>
            <input 
              id="llmEndpoint" 
              {...register('llmEndpoint')} 
              placeholder="http://127.0.0.1:11434"
            />
            {errors.llmEndpoint && <span className="error-text">{errors.llmEndpoint.message}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="llmModel">LLM Model Name</label>
            <input 
              id="llmModel" 
              {...register('llmModel')} 
              placeholder="qwen2.5:0.5b"
            />
            {errors.llmModel && <span className="error-text">{errors.llmModel.message}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="ttsEndpoint">TTS Endpoint URL</label>
            <input 
              id="ttsEndpoint" 
              {...register('ttsEndpoint')} 
              placeholder="http://127.0.0.1:8000/tts"
            />
            {errors.ttsEndpoint && <span className="error-text">{errors.ttsEndpoint.message}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="live2dModelUrl">Live2D Model URL (Local or Remote)</label>
            <input 
              id="live2dModelUrl" 
              {...register('live2dModelUrl')} 
              placeholder="/models/shizuku/shizuku.model.json"
            />
            {errors.live2dModelUrl && <span className="error-text">{errors.live2dModelUrl.message}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="modelScale">Live2D Model Scale ({currentScale}x)</label>
            <input 
              type="range"
              id="modelScale" 
              min="0.1" max="3.0" step="0.1"
              {...register('modelScale')} 
            />
            {errors.modelScale && <span className="error-text">{errors.modelScale.message}</span>}
          </div>

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="action-button start">Save Settings</button>
          </div>
        </form>
      </div>
    </div>
  );
}
