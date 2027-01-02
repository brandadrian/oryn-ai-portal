// The one library of models of the running game. Nothing is loaded before somebody asks for a look
import { ModelLibrary } from '../../world/models/model-library';
import { content } from '../parts/core/loaded-data';
import { DETAIL } from '../parts/core/quality/levels';

let library: ModelLibrary | null = null;

export function gameModels(): ModelLibrary {
  const { modelPicture: maxWidth, sharp } = DETAIL;
  library ??= new ModelLibrary(content.models, { maxWidth, sharp });
  return library;
}
