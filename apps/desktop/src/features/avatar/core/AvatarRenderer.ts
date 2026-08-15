import { Application } from 'pixi.js';
import { Live2DModel } from 'pixi-live2d-display';

// Expose PIXI to window for pixi-live2d-display compatibility
import * as PIXI from 'pixi.js';
(window as unknown as { PIXI: typeof PIXI }).PIXI = PIXI;

export class AvatarRenderer {
  private app: Application;
  private model: Live2DModel | null = null;
  private container: HTMLElement;
  private isDestroyed = false;
  private isInitialized = false;
  private customScale: number = 1.0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.app = new Application();
  }

  public async initialize(modelUrl: string) {
    await this.app.init({
      backgroundAlpha: 0,
      resizeTo: this.container,
    });
    
    // If React unmounted us while we were awaiting init(), abort!
    if (this.isDestroyed) {
      this.app.destroy(true);
      return;
    }
    
    this.isInitialized = true;
    this.container.appendChild(this.app.canvas);

    if (modelUrl) {
      try {
        // Load the Live2D model
        this.model = await Live2DModel.from(modelUrl);

        if (this.isDestroyed) {
          this.model.destroy({ children: true });
          return;
        }

        // Add to stage
        this.app.stage.addChild(this.model as unknown as import('pixi.js').Container);

        // Initial resize
        this.resize();
      } catch (err) {
        console.warn("Failed to load modelUrl:", modelUrl, err);
      }
    }

    // Listen to resize events
    window.addEventListener('resize', this.resize);
  }

  private resize = () => {
    if (!this.model || this.isDestroyed) return;
    
    // Scale model to fit the container
    const scaleX = this.container.clientWidth / this.model.width;
    const scaleY = this.container.clientHeight / this.model.height;
    // Fit the model taking the smallest ratio to ensure it fits, add a slight padding, and apply custom scale
    const scale = Math.min(scaleX, scaleY) * 0.9 * this.customScale; 
    
    this.model.scale.set(scale, scale);
    
    // Center model
    this.model.x = (this.container.clientWidth - this.model.width * scale) / 2;
    this.model.y = (this.container.clientHeight - this.model.height * scale) / 2;
  };

  public setScale(scale: number) {
    this.customScale = scale;
    this.resize();
  }

  /**
   * Sets the expression of the Live2D model.
   * Maps a standard emotion (e.g., 'happy') to the specific .exp3.json filename.
   */
  public setExpression(emotion: string) {
    if (!this.model || this.isDestroyed) return;

    // Map standard emotions to specific .exp3.json names defined in the model
    const emotionMap: Record<string, string> = {
      happy: 'F01_Happy',
      sad: 'F02_Sad',
      angry: 'F03_Angry',
      neutral: 'F04_Neutral',
    };

    const expName = emotionMap[emotion] || emotionMap.neutral;
    this.model.expression(expName);
  }

  /**
   * Drives the lip-sync of the Live2D model.
   * @param amplitude The amplitude of the audio, expected to be between 0.0 and 1.0.
   */
  public setLipSync(amplitude: number) {
    if (!this.model || this.isDestroyed) return;
    
    // Clamp amplitude between 0 and 1
    const clampedAmplitude = Math.max(0, Math.min(1, amplitude));
    
    // Drive the ParamMouthOpenY parameter
    (this.model.internalModel.coreModel as { setParameterValueById: (id: string, value: number) => void }).setParameterValueById(
      'ParamMouthOpenY',
      clampedAmplitude
    );
  }

  /**
   * Halts the render loop, cleans up WebGL contexts, and removes event listeners.
   */
  public destroy() {
    this.isDestroyed = true;
    window.removeEventListener('resize', this.resize);
    
    if (this.model) {
      this.model.destroy({ children: true });
    }
    
    // Only destroy app if init() completed, otherwise let the init() Promise handle it
    if (this.isInitialized) {
      this.app.destroy(true, { children: true } as unknown as import('pixi.js').DestroyOptions);
    }
  }
}
