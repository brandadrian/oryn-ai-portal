// A question to the player with a few answers, see ui/choice
import { ChoiceQuestion, type ChoiceSettings } from '../../../ui/choice/choice-question';

export const createChoice = <Id extends string>(settings: ChoiceSettings<Id>): ChoiceQuestion<Id> =>
  new ChoiceQuestion(settings);

export function setup(): void {
  // Questions are created by the parts that ask them
}
