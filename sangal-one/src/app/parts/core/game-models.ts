// The one library of models of the running game. Nothing is loaded before somebody asks for a look
import { ModelLibrary } from '../../../world/models/model-library';
import { content } from './loaded-data';
import { parts } from '../parts';

/** Looks of buses and trains and of the people who sit in them */
const IN_TRAFFIC = /^(bus|train|people-seated)/;

let library: ModelLibrary | null = null;

export function gameModels(): ModelLibrary {
  const { modelPicture, vehiclePicture, sharp } = parts.levels.DETAIL;
  const maxWidthOf = (lookId: string) => (IN_TRAFFIC.test(lookId) ? vehiclePicture : modelPicture);
  library ??= new ModelLibrary(content.models, { maxWidthOf, sharp });
  return library;
}
